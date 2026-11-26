'use strict';

const ARABIC_CLASSES = new Set(['ara', 'arabic', 'naskh']);

function escapeText(value) {
  return String(value)
    .replace(/&(?!(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]+);)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function attrsToString(attrs, options = {}) {
  const classes = (attrs.classes || []).slice();
  const values = Object.assign({}, attrs.attrs || {});
  if (attrs.id) values.id = attrs.id;

  if (options.arabic && classes.some(c => ARABIC_CLASSES.has(c))) {
    if (!Object.prototype.hasOwnProperty.call(values, 'lang')) values.lang = 'ar';
    if (!Object.prototype.hasOwnProperty.call(values, 'dir')) values.dir = 'rtl';
  }
  if (values.target === '_blank' && !values.rel) values.rel = 'noopener';

  if (classes.length) values.class = classes.join(' ');
  const out = [];
  for (const [key, value] of Object.entries(values)) {
    if (value === false || value === null || value === undefined) continue;
    if (value === true) out.push(key);
    else out.push(`${key}="${escapeText(value)}"`);
  }
  return out.length ? ' ' + out.join(' ') : '';
}

function renderInline(nodes) {
  return nodes.map(node => {
    switch (node.type) {
      case 'text':
        return escapeText(node.value);
      case 'strong':
        return `<strong${attrsToString(node.attrs || { classes: [] })}>${renderInline(node.children)}</strong>`;
      case 'em':
        return `<em${attrsToString(node.attrs || { classes: [] })}>${renderInline(node.children)}</em>`;
      case 'code':
        return `<code${attrsToString(node.attrs || { classes: [] })}>${escapeText(node.value)}</code>`;
      case 'codeComponent':
        return `<code${attrsToString(node.attrs || { classes: [] })}>${renderInline(node.children)}</code>`;
      case 'link': {
        const attrs = node.attrs || { classes: [] };
        const href = Object.assign({ href: node.href }, attrs.attrs || {});
        return `<a${attrsToString({ id: attrs.id, classes: attrs.classes || [], attrs: href })}>${renderInline(node.children)}</a>`;
      }
      case 'image': {
        const attrs = node.attrs || { classes: [] };
        const values = Object.assign({ src: node.src, alt: node.alt }, attrs.attrs || {});
        return `<img${attrsToString({ id: attrs.id, classes: attrs.classes || [], attrs: values })}>`;
      }
      case 'span': {
        const attrs = node.attrs || { classes: [] };
        const isQuote = (attrs.classes || []).includes('quote');
        if (isQuote) {
          const copy = { id: attrs.id, classes: (attrs.classes || []).filter(c => c !== 'quote'), attrs: attrs.attrs || {} };
          return `<q${attrsToString(copy)}>${renderInline(node.children)}</q>`;
        }
        return `<span${attrsToString(attrs, { arabic: true })}>${renderInline(node.children)}</span>`;
      }
      case 'ruby':
        return `<ruby${attrsToString(node.attrs || { classes: [] })}>${escapeText(node.base)}<rp>(</rp><rt>${escapeText(node.annotation)}</rt><rp>)</rp></ruby>`;
      case 'br':
        return '<br>';
      case 'raw':
        return node.value;
      default:
        return '';
    }
  }).join('');
}

function renderBlocks(blocks, context = {}) {
  return blocks.map(block => {
    switch (block.type) {
      case 'paragraph':
        return `<p${attrsToString(block.attrs || { classes: [] })}>${renderInline(block.children)}</p>`;
      case 'heading':
        return `<h${block.level}${attrsToString(block.attrs || { classes: [] })}>${renderInline(block.children)}</h${block.level}>`;
      case 'list': {
        const tag = block.ordered ? 'ol' : 'ul';
        const start = block.ordered && block.start && block.start !== 1 ? ` start="${block.start}"` : '';
        const items = block.items.map(item => {
          const nested = item.blocks && item.blocks.length ? renderBlocks(item.blocks, context) : '';
          return `<li${attrsToString(item.attrs || { classes: [] })}>${renderInline(item.children)}${nested}</li>`;
        }).join('');
        return `<${tag}${start}${attrsToString(block.attrs || { classes: [] })}>${items}</${tag}>`;
      }
      case 'blockquote':
        return `<blockquote${attrsToString(block.attrs || { classes: [] })}>${renderBlocks(block.children)}</blockquote>`;
      case 'table':
        return renderTable(block, context);
      case 'quote': {
        const attrs = block.attrs || { classes: [] };
        const source = attrs.attrs && (attrs.attrs.source || attrs.attrs.author || attrs.attrs.cite);
        const htmlAttrs = { id: attrs.id, classes: attrs.classes || [], attrs: {} };
        for (const key of ['class', 'id', 'lang', 'dir']) {
          if (attrs.attrs && attrs.attrs[key] !== undefined) htmlAttrs.attrs[key] = attrs.attrs[key];
        }
        return `<blockquote${attrsToString(htmlAttrs)}>${renderBlocks(block.children)}${source ? `<cite>——${escapeText(source)}</cite>` : ''}</blockquote>`;
      }
      case 'columns': {
        const attrs = block.attrs || { classes: [] };
        const classes = (attrs.classes || []).includes('suitcase') ? attrs.classes : ['suitcase'].concat(attrs.classes || []);
        return `<div class="${classes.join(' ')}"><div>${renderBlocks(block.children, { inColumns: true })}</div></div>`;
      }
      case 'container':
        return `<div${attrsToString(block.attrs || { classes: [] })}>${renderBlocks(block.children)}</div>`;
      case 'note': {
        const attrs = block.attrs || { classes: [] };
        const type = (attrs.attrs && attrs.attrs.type) || 'note';
        const classes = ['note', 'note-' + type].concat(attrs.classes || []);
        const title = attrs.attrs && attrs.attrs.title ? `<p class="note-title">${escapeText(attrs.attrs.title)}</p>` : '';
        return `<aside${attrsToString({ id: attrs.id, classes, attrs: {} })}>${title}${renderBlocks(block.children)}</aside>`;
      }
      case 'figure': {
        const attrs = block.attrs || { classes: [] };
        const values = attrs.attrs || {};
        const img = `<img src="${escapeText(values.src || '')}" alt="${escapeText(values.alt || '')}"${values.width ? ` width="${escapeText(values.width)}"` : ''}${values.height ? ` height="${escapeText(values.height)}"` : ''}>`;
        const caption = block.caption && block.caption.length ? `<figcaption>${renderInline(block.caption)}</figcaption>` : '';
        return `<figure${attrsToString({ id: attrs.id, classes: attrs.classes || [], attrs: {} })}>${img}${caption}</figure>`;
      }
      case 'raw':
        return block.value;
      case 'codeBlock': {
        const lang = block.lang ? ` class="language-${escapeText(block.lang)}"` : '';
        return `<pre><code${lang}>${escapeText(block.value)}</code></pre>`;
      }
      case 'hr':
        return '<hr>';
      default:
        return '';
    }
  }).join('\n');
}

function renderTable(block, context = {}) {
  const attrs = block.attrs || { classes: [] };
  const tableAttrs = { id: attrs.id, classes: attrs.classes || [], attrs: {} };
  for (const key of ['lang', 'dir']) {
    if (attrs.attrs && attrs.attrs[key] !== undefined) tableAttrs.attrs[key] = attrs.attrs[key];
  }
  const caption = block.caption ? `<caption>${escapeText(block.caption)}</caption>` : '';
  const head = block.header
    ? `<thead><tr>${block.header.cells.map(cell => renderCell(cell, true)).join('')}</tr></thead>`
    : '';
  const body = `<tbody>${block.rows.map(row => `<tr${attrsToString(row.attrs || { classes: [] })}>${row.cells.map(cell => renderCell(cell, false)).join('')}</tr>`).join('')}</tbody>`;
  const table = `<table${attrsToString(tableAttrs)}>${caption}${head}${body}</table>`;
  if (context.inColumns) return table;
  const wrapper = attrs.attrs && attrs.attrs.wrapper === 'false' ? table : `<div class="TW">${table}</div>`;
  return wrapper;
}

function renderCell(cell, header) {
  const tag = header ? 'th' : 'td';
  return `<${tag}${attrsToString(cell.attrs || { classes: [] })}>${renderInline(cell.children)}</${tag}>`;
}

function renderDocument(doc) {
  return renderBlocks(doc.blocks);
}

const renderApi = { renderDocument, renderInline, renderBlocks, escapeText };
if (typeof module !== 'undefined' && module.exports) {
  module.exports = renderApi;
}
if (typeof window !== 'undefined') {
  window.BSRender = renderApi;
}
