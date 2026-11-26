'use strict';

class ParseError extends Error {
  constructor(message, line) {
    super(line ? `line ${line}: ${message}` : message);
    this.name = 'ParseError';
    this.line = line || 0;
  }
}

function emptyAttrs() {
  return { id: null, classes: [], attrs: {} };
}

function parseScalar(value) {
  const v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1).replace(/\\(["'\\])/g, '$1');
  }
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d+$/.test(v)) return Number(v);
  return v;
}

function parseFrontmatter(lines) {
  if (!lines.length || lines[0].trim() !== '---') return { meta: {}, index: 0 };
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') { end = i; break; }
  }
  if (end < 0) throw new ParseError('unclosed frontmatter', 1);
  const meta = {};
  let currentKey = null;
  let lastItem = null;
  for (let i = 1; i < end; i++) {
    const raw = lines[i];
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const top = raw.match(/^([A-Za-z0-9_-]+):(?:\s*(.*))?$/);
    if (top) {
      const key = top[1];
      const rest = (top[2] || '').trim();
      currentKey = key;
      lastItem = null;
      if (rest) meta[key] = parseScalar(rest);
      else meta[key] = [];
      continue;
    }
    const item = raw.match(/^\s+-\s*(.*)$/);
    if (item && currentKey) {
      const value = item[1].trim();
      if (/^[A-Za-z0-9_-]+:/.test(value)) {
        const kv = value.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
        lastItem = {};
        lastItem[kv[1]] = parseScalar(kv[2] || '');
        meta[currentKey].push(lastItem);
      } else {
        meta[currentKey].push(parseScalar(value));
        lastItem = null;
      }
      continue;
    }
    const kv = raw.match(/^\s+([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv && lastItem) {
      lastItem[kv[1]] = parseScalar(kv[2] || '');
      continue;
    }
    throw new ParseError(`unsupported frontmatter line: ${raw}`, i + 1);
  }
  return { meta, index: end + 1 };
}

function readAttrValue(body, i) {
  if (body[i] === '"' || body[i] === "'") {
    const quote = body[i];
    let out = '';
    i++;
    while (i < body.length) {
      if (body[i] === '\\' && i + 1 < body.length) {
        out += body[i + 1];
        i += 2;
      } else if (body[i] === quote) {
        return { value: out, pos: i + 1 };
      } else {
        out += body[i++];
      }
    }
    return { value: out, pos: i };
  }
  let out = '';
  while (i < body.length && !/\s/.test(body[i])) out += body[i++];
  return { value: out, pos: i };
}

function parseAttrsBody(body) {
  const attrs = emptyAttrs();
  let i = 0;
  while (i < body.length) {
    while (i < body.length && /\s/.test(body[i])) i++;
    if (i >= body.length) break;
    if (body[i] === '.') {
      i++;
      let cls = '';
      while (i < body.length && !/\s/.test(body[i])) cls += body[i++];
      if (cls) attrs.classes.push(cls);
      continue;
    }
    if (body[i] === '#') {
      i++;
      let id = '';
      while (i < body.length && !/\s/.test(body[i])) id += body[i++];
      attrs.id = id;
      continue;
    }
    let key = '';
    while (i < body.length && !/[\s=]/.test(body[i])) key += body[i++];
    if (!key) { i++; continue; }
    while (i < body.length && /\s/.test(body[i])) i++;
    if (body[i] === '=') {
      i++;
      while (i < body.length && /\s/.test(body[i])) i++;
      const v = readAttrValue(body, i);
      attrs.attrs[key] = v.value;
      i = v.pos;
    } else {
      attrs.attrs[key] = true;
    }
  }
  return attrs;
}

function parseAttrsAt(text, start) {
  if (text[start] !== '{') return { attrs: emptyAttrs(), pos: start, found: false };
  let i = start + 1;
  let quote = null;
  for (; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '}') {
      return { attrs: parseAttrsBody(text.slice(start + 1, i)), pos: i + 1, found: true };
    }
  }
  return { attrs: emptyAttrs(), pos: start, found: false };
}

function findEscapeAware(text, start, needle) {
  let i = start;
  while (i <= text.length - needle.length) {
    if (text[i] === '\\') { i += 2; continue; }
    if (text.startsWith(needle, i)) return i;
    i++;
  }
  return -1;
}

function findMatching(text, start, open, close) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\') { i++; continue; }
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function findEmphasisClose(text, start, token) {
  let i = start;
  while (i < text.length) {
    if (text[i] === '\\') { i += 2; continue; }
    if (text.startsWith(token, i)) {
      if (token === '*' && text[i - 1] === '*' && text[i + 1] === '*') { i += 2; continue; }
      return i;
    }
    i++;
  }
  return -1;
}

function parseInline(text) {
  const nodes = [];
  let textBuf = '';
  let i = 0;

  function flush() {
    if (textBuf) {
      nodes.push({ type: 'text', value: textBuf });
      textBuf = '';
    }
  }

  function addAttrs(node, attrs) {
    if (attrs && (attrs.id || attrs.classes.length || Object.keys(attrs.attrs).length)) node.attrs = attrs;
    return node;
  }

  while (i < text.length) {
    if (text[i] === '\\') {
      textBuf += i + 1 < text.length ? text[i + 1] : '\\';
      i += 2;
      continue;
    }
    if (text.startsWith('<br>', i)) {
      flush();
      nodes.push({ type: 'br' });
      i += 4;
      continue;
    }
    if (text[i] === '\n') {
      textBuf += ' ';
      i++;
      continue;
    }

    // triple emphasis: ***text***
    if (text.startsWith('***', i)) {
      const end = findEmphasisClose(text, i + 3, '***');
      if (end >= 0) {
        flush();
        const attrs = parseAttrsAt(text, end + 3);
        const inner = { type: 'em', children: parseInline(text.slice(i + 3, end)) };
        const node = { type: 'strong', children: [inner] };
        addAttrs(node, attrs.found ? attrs.attrs : null);
        nodes.push(node);
        i = attrs.found ? attrs.pos : end + 3;
        continue;
      }
    }

    // strong
    if (text.startsWith('**', i)) {
      const end = findEmphasisClose(text, i + 2, '**');
      if (end >= 0) {
        flush();
        const attrs = parseAttrsAt(text, end + 2);
        const node = { type: 'strong', children: parseInline(text.slice(i + 2, end)) };
        addAttrs(node, attrs.found ? attrs.attrs : null);
        nodes.push(node);
        i = attrs.found ? attrs.pos : end + 2;
        continue;
      }
    }

    // emphasis
    if (text[i] === '*') {
      const end = findEmphasisClose(text, i + 1, '*');
      if (end >= 0) {
        flush();
        const attrs = parseAttrsAt(text, end + 1);
        const node = { type: 'em', children: parseInline(text.slice(i + 1, end)) };
        addAttrs(node, attrs.found ? attrs.attrs : null);
        nodes.push(node);
        i = attrs.found ? attrs.pos : end + 1;
        continue;
      }
    }

    // inline code
    if (text[i] === '`') {
      let n = 0;
      while (text[i + n] === '`') n++;
      const token = '`'.repeat(n);
      const end = findEscapeAware(text, i + n, token);
      if (end >= 0) {
        flush();
        const attrs = parseAttrsAt(text, end + n);
        const node = { type: 'code', value: text.slice(i + n, end) };
        addAttrs(node, attrs.found ? attrs.attrs : null);
        nodes.push(node);
        i = attrs.found ? attrs.pos : end + n;
        continue;
      }
    }

    // image
    if (text.startsWith('![', i)) {
      const close = findMatching(text, i + 1, '[', ']');
      if (close >= 0 && text[close + 1] === '(') {
        const paren = findMatching(text, close + 1, '(', ')');
        if (paren >= 0) {
          flush();
          const attrs = parseAttrsAt(text, paren + 1);
          const node = {
            type: 'image',
            alt: text.slice(i + 2, close),
            src: text.slice(close + 2, paren),
          };
          addAttrs(node, attrs.found ? attrs.attrs : null);
          nodes.push(node);
          i = attrs.found ? attrs.pos : paren + 1;
          continue;
        }
      }
    }

    // link or span
    if (text[i] === '[') {
      const close = findMatching(text, i, '[', ']');
      if (close >= 0) {
        if (text[close + 1] === '(') {
          const paren = findMatching(text, close + 1, '(', ')');
          if (paren >= 0) {
            flush();
            const attrs = parseAttrsAt(text, paren + 1);
            const node = {
              type: 'link',
              href: text.slice(close + 2, paren),
              children: parseInline(text.slice(i + 1, close)),
            };
            addAttrs(node, attrs.found ? attrs.attrs : null);
            nodes.push(node);
            i = attrs.found ? attrs.pos : paren + 1;
            continue;
          }
        } else if (text[close + 1] === '{') {
          const attrs = parseAttrsAt(text, close + 1);
          if (attrs.found) {
            flush();
            const node = { type: 'span', children: parseInline(text.slice(i + 1, close)) };
            addAttrs(node, attrs.attrs);
            nodes.push(node);
            i = attrs.pos;
            continue;
          }
        }
      }
    }

    // ruby
    if (text.startsWith('ruby[', i)) {
      const close = findMatching(text, i + 4, '[', ']');
      if (close >= 0) {
        const body = text.slice(i + 5, close);
        let split = -1;
        for (let k = 0; k < body.length; k++) {
          if (body[k] === '\\') { k++; continue; }
          if (body[k] === '|') { split = k; break; }
        }
        if (split >= 0) {
          flush();
          const attrs = parseAttrsAt(text, close + 1);
          const node = {
            type: 'ruby',
            base: body.slice(0, split),
            annotation: body.slice(split + 1),
          };
          addAttrs(node, attrs.found ? attrs.attrs : null);
          nodes.push(node);
          i = attrs.found ? attrs.pos : close + 1;
          continue;
        }
      }
    }

    // code component with nested inline content
    if (text.startsWith('code[', i)) {
      const close = findMatching(text, i + 4, '[', ']');
      if (close >= 0) {
        flush();
        const attrs = parseAttrsAt(text, close + 1);
        const node = { type: 'codeComponent', children: parseInline(text.slice(i + 5, close)) };
        addAttrs(node, attrs.found ? attrs.attrs : null);
        nodes.push(node);
        i = attrs.found ? attrs.pos : close + 1;
        continue;
      }
    }

    // raw inline HTML
    if (text.startsWith('raw[', i)) {
      const close = findMatching(text, i + 3, '[', ']');
      if (close >= 0) {
        flush();
        nodes.push({ type: 'raw', value: text.slice(i + 4, close) });
        i = close + 1;
        continue;
      }
    }

    textBuf += text[i];
    i++;
  }
  flush();
  return nodes;
}

function isBlank(line) { return !line || !line.trim(); }

function isBlockStart(line) {
  return /^(#{1,6})\s+/.test(line)
    || /^:::\s*[A-Za-z]/.test(line)
    || /^```/.test(line)
    || /^\s*([-+*]|\d+[.)])(?:\s+|$)/.test(line)
    || /^>\s?/.test(line)
    || /^---\s*$/.test(line)
    || /^\{[^}\n]*\}\s+/.test(line);
}

function parseTable(contentLines, attrs, line) {
  const lines = contentLines.filter(l => !isBlank(l));
  if (!lines.length) throw new ParseError('empty table', line);
  const defaultHeader = attrs.attrs.header !== 'false' && attrs.attrs.header !== false;
  let rows = [];
  let pendingRowAttrs = null;
  for (const raw of lines) {
    if (raw.trim().startsWith('|>')) {
      const a = raw.trim().slice(2).trim();
      const parsed = parseAttrsAt(a, 0);
      pendingRowAttrs = parsed.found ? parsed.attrs : null;
      continue;
    }
    if (!raw.trim().startsWith('|')) {
      throw new ParseError(`table row must start with |: ${raw}`, line);
    }
    let s = raw.trim();
    if (s.startsWith('|')) s = s.slice(1);
    if (s.endsWith('|')) s = s.slice(0, -1);
    const cells = [];
    let cur = '';
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '\\' && s[i + 1] === '|') { cur += '|'; i++; continue; }
      if (s[i] === '|') { cells.push(cur); cur = ''; continue; }
      cur += s[i];
    }
    cells.push(cur);
    const parsedCells = cells.map(cell => {
      let body = cell.trim();
      let cellAttrs = emptyAttrs();
      const a = parseAttrsAt(body, 0);
      if (a.found) {
        cellAttrs = a.attrs;
        body = body.slice(a.pos).trim();
      }
      return { attrs: cellAttrs, children: parseInline(body) };
    });
    rows.push({ attrs: pendingRowAttrs || emptyAttrs(), cells: parsedCells });
    pendingRowAttrs = null;
  }

  let header = null;
  if (defaultHeader) {
    if (rows.length >= 2) {
      const sep = rows[1].cells;
      if (sep.every(c => c.children.length === 1 && c.children[0].type === 'text' && /^:?-{3,}:?$/.test(c.children[0].value.trim()))) {
        header = rows[0];
        rows = rows.slice(2);
      }
    }
    if (!header && attrs.attrs.header === true) {
      throw new ParseError('table header requested but no separator row found', line);
    }
  }

  return {
    type: 'table',
    attrs,
    header,
    rows,
    caption: attrs.attrs.caption || null,
    line,
  };
}

function parseBlocks(lines, context = {}) {
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (isBlank(line)) { i++; continue; }

    // fenced component
    const comp = line.match(/^:::\s*([A-Za-z][\w-]*)\s*(\{.*\})?\s*$/);
    if (comp && !/^:::\s*$/.test(line)) {
      const name = comp[1].toLowerCase();
      const attrs = comp[2] ? parseAttrsBody(comp[2].slice(1, -1)) : emptyAttrs();
      const content = [];
      let depth = 1;
      let j = i + 1;
      for (; j < lines.length; j++) {
        if (/^:::\s*[A-Za-z]/.test(lines[j])) depth++;
        else if (/^:::\s*$/.test(lines[j])) {
          depth--;
          if (depth === 0) break;
        }
        content.push(lines[j]);
      }
      if (depth !== 0) throw new ParseError(`unclosed component ${name}`, i + 1);
      const parsed = parseComponent(name, attrs, content, i + 1);
      blocks.push(parsed);
      i = j + 1;
      continue;
    }

    if (/^:::\s*$/.test(line)) throw new ParseError('unexpected component close', i + 1);

    // fenced code
    if (/^```/.test(line)) {
      const info = line.slice(3).trim();
      const attrs = info.startsWith('{') ? parseAttrsAt(info, 0) : { attrs: emptyAttrs(), pos: 0, found: false };
      const content = [];
      let j = i + 1;
      while (j < lines.length && !/^```\s*$/.test(lines[j])) content.push(lines[j++]);
      if (j >= lines.length) throw new ParseError('unclosed code fence', i + 1);
      const lang = !attrs.found ? info : (attrs.attrs.attrs.lang || '');
      blocks.push({ type: 'codeBlock', lang, value: content.join('\n'), attrs: attrs.found ? attrs.attrs : emptyAttrs() });
      i = j + 1;
      continue;
    }

    // heading
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      let rest = heading[2].trim();
      let attrs = emptyAttrs();
      const a = parseAttrsAt(rest, 0);
      if (a.found) { attrs = a.attrs; rest = rest.slice(a.pos).trim(); }
      blocks.push({
        type: 'heading',
        level: heading[1].length,
        children: parseInline(rest),
        attrs,
        line: i + 1,
      });
      i++;
      continue;
    }

    if (/^---\s*$/.test(line)) {
      blocks.push({ type: 'hr', line: i + 1 });
      i++;
      continue;
    }

    // list (supports indented nested lists)
    const listStart = line.match(/^(\s*)([-+*]|\d+[.)])(?:\s+(.*))?$/);
    if (listStart) {
      const baseIndent = listStart[1].length;
      const ordered = /\d/.test(listStart[2]);
      const start = ordered ? parseInt(listStart[2], 10) : null;
      const items = [];
      const listRegex = /^(\s*)([-+*]|\d+[.)])(?:\s+(.*))?$/;
      while (i < lines.length) {
        const m = lines[i].match(listRegex);
        if (!m || m[1].length !== baseIndent) break;
        const item = { attrs: emptyAttrs(), children: parseInline(m[3] || '') };
        i++;
        const continuation = [];
        while (i < lines.length) {
          const raw = lines[i];
          if (isBlank(raw)) {
            let k = i + 1;
            while (k < lines.length && isBlank(lines[k])) k++;
            if (k < lines.length && (lines[k].match(/^\s*/) || [''])[0].length > baseIndent) {
              continuation.push('');
              i++;
              continue;
            }
            break;
          }
          const indent = (raw.match(/^\s*/) || [''])[0].length;
          const next = raw.match(listRegex);
          if (next && next[1].length === baseIndent) break;
          if (indent <= baseIndent) break;
          continuation.push(raw);
          i++;
        }
        if (continuation.some(l => l.trim())) {
          const indents = continuation.filter(l => l.trim()).map(l => (l.match(/^\s*/) || [''])[0].length);
          const minIndent = indents.length ? Math.min.apply(null, indents) : 0;
          item.blocks = parseBlocks(continuation.map(l => l.slice(Math.min(minIndent, l.length))));
        }
        items.push(item);
      }
      blocks.push({ type: 'list', ordered, start: start && start !== 1 ? start : null, items, attrs: emptyAttrs(), line: i + 1 });
      continue;
    }

    // blockquote
    if (/^>\s?/.test(line)) {
      const inner = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        inner.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', children: parseBlocks(inner), attrs: emptyAttrs() });
      continue;
    }

    // paragraph (the first line may be a block-attribute prefix)
    const paragraph = [lines[i]];
    i++;
    while (i < lines.length && !isBlank(lines[i]) && !isBlockStart(lines[i])) {
      paragraph.push(lines[i]);
      i++;
    }
    if (!paragraph.length) { i++; continue; }
    let text = paragraph.join('\n');
    let attrs = emptyAttrs();
    const a = parseAttrsAt(text, 0);
    if (a.found) {
      attrs = a.attrs;
      text = text.slice(a.pos).replace(/^\s+/, '');
    }
    blocks.push({ type: 'paragraph', children: parseInline(text), attrs, line: i - paragraph.length + 1 });
  }
  return blocks;
}

function parseComponent(name, attrs, content, line) {
  if (name === 'table') return parseTable(content, attrs, line);
  if (name === 'html') return { type: 'raw', value: content.join('\n'), line };
  if (name === 'quote') {
    return { type: 'quote', children: parseBlocks(content), attrs, line };
  }
  if (name === 'columns') {
    return { type: 'columns', children: parseBlocks(content), attrs, line };
  }
  if (name === 'container') {
    return { type: 'container', children: parseBlocks(content), attrs, line };
  }
  if (name === 'note') {
    return { type: 'note', children: parseBlocks(content), attrs, line };
  }
  if (name === 'figure') {
    const caption = content.join(' ').trim();
    return { type: 'figure', attrs, caption: caption ? parseInline(caption) : [], line };
  }
  if (name === 'list') {
    const blocks = parseBlocks(content);
    const list = blocks.find(b => b.type === 'list');
    if (!list) throw new ParseError('list component contains no list', line);
    list.attrs = attrs;
    return list;
  }
  throw new ParseError(`unknown component: ${name}`, line);
}

function parseDocument(source) {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  const { meta, index } = parseFrontmatter(lines);
  const blocks = parseBlocks(lines.slice(index));
  return { meta, blocks };
}

const parserApi = { parseDocument, parseInline, parseAttrsBody, ParseError };
if (typeof module !== 'undefined' && module.exports) {
  module.exports = parserApi;
}
if (typeof window !== 'undefined') {
  window.BSParser = parserApi;
}
