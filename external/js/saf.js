// saf.js - 浏览器端 Sanskrit 语法标注解析器
// 坐标规范见 docs/Sanskrit-Dimension.html。
(function (global) {
    'use strict';

    var PUNCTUATION_REGEX = /[.,!?;:।॥|]+$/;

    var AXES = {
        verb: [
            { name: 'lakara', values: ['Pres', 'Impf', 'Perf', 'PPer', 'Aori', 'Futu', 'Cond', 'Impe', 'Opt', 'Prec', 'PFut'] },
            { name: 'pada', values: ['A', 'M', '*A', '*M'] },
            { name: 'purusa', values: ['1', '2', '3'] },
            { name: 'vacana', values: ['sg', 'du', 'pl'] },
        ],
        participle: [
            { name: 'tense', values: ['Pres', 'Perf', 'Futu', 'Past'] },
            { name: 'voice', values: ['A', 'M', 'P'] },
            { name: 'case', values: ['Nom', 'Acc', 'Instr', 'Dat', 'Abl', 'Gen', 'Loc', 'Voc'] },
            { name: 'vacana', values: ['sg', 'du', 'pl'] },
            { name: 'linga', values: ['m', 'f', 'n'] },
        ],
        noun: [
            { name: 'case', values: ['Nom', 'Acc', 'Instr', 'Dat', 'Abl', 'Gen', 'Loc', 'Voc'] },
            { name: 'vacana', values: ['sg', 'du', 'pl'] },
            { name: 'linga', values: ['m', 'f', 'n'] },
        ],
        indecl: [
            { name: 'type', values: ['Conv', 'Inf'] },
        ],
    };

    var BLOCK_ALIASES = {
        verb: 'verb',
        v: 'verb',
        participle: 'participle',
        part: 'participle',
        noun: 'noun',
        n: 'noun',
        indecl: 'indecl',
        ind: 'indecl',
    };

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function safeClass(value) {
        return String(value).replace(/\*/g, 'star').replace(/[^A-Za-z0-9_-]/g, '_');
    }

    function parseAnnotation(annotation) {
        var raw = String(annotation || '').trim();
        if (!raw) return { block: null, coords: [], error: null };
        var parts = raw.split('.');
        var block = BLOCK_ALIASES[parts.shift()];
        if (!block) {
            return { block: null, coords: [], error: '未知块类型: ' + raw };
        }
        var axes = AXES[block];
        if (parts.length !== axes.length) {
            return {
                block: block,
                coords: parts,
                error:
                    block +
                    ' 需要 ' +
                    axes.length +
                    ' 个坐标，实际为 ' +
                    parts.length +
                    ' 个: ' +
                    raw,
            };
        }
        for (var i = 0; i < axes.length; i++) {
            var value = parts[i];
            if (axes[i].values.indexOf(value) === -1) {
                return {
                    block: block,
                    coords: parts,
                    error: axes[i].name + ' 的取值无效: ' + value,
                };
            }
        }
        return { block: block, coords: parts, error: null };
    }

    function parseUnit(token) {
        var attrMatch = token.match(/\{([^}]*)\}/);
        var annotation = attrMatch ? attrMatch[1].trim() : '';
        var word = attrMatch ? token.replace(/\{[^}]*\}/, '').trim() : token.trim();

        var punctuation = '';
        var punctMatch = word.match(PUNCTUATION_REGEX);
        if (punctMatch) {
            punctuation = punctMatch[0];
            word = word.slice(0, -punctuation.length);
        }

        var parsed = parseAnnotation(annotation);
        return {
            word: word,
            punctuation: punctuation,
            block: parsed.block,
            coords: parsed.coords,
            error: parsed.error,
        };
    }

    function generateSpan(data) {
        var classes = ['saf-word'];
        if (data.block) classes.push('saf-' + data.block);
        for (var i = 0; i < data.coords.length; i++) {
            classes.push('saf-coord-' + safeClass(data.coords[i]));
        }
        if (data.error) classes.push('saf-invalid');

        var attrs = '';
        if (data.block) attrs += " data-block='" + escapeHtml(data.block) + "'";
        if (data.coords.length) attrs += " data-coords='" + escapeHtml(data.coords.join('.')) + "'";
        if (data.error) attrs += " data-error='" + escapeHtml(data.error) + "'";

        var html =
            "<span class='saf-token'" +
            attrs +
            "><span class='" +
            escapeHtml(classes.join(' ')) +
            "'>" +
            escapeHtml(data.word) +
            '</span>';

        if (data.block) {
            html += "<span class='dwarf'>." + escapeHtml(data.block) + '</span>';
        }
        for (var j = 0; j < data.coords.length; j++) {
            html += "<span class='dwarf'>." + escapeHtml(data.coords[j]) + '</span>';
        }
        if (data.error) {
            html += "<span class='dwarf'>.error</span>";
        }
        html += '</span>';
        return html;
    }

    function parseInput(text) {
        var tokens = text.match(/(?:[^\s{}]*\{[^}]*\}[^\s]*)|(?:[^\s{}]+)/g) || [];
        var units = [];
        for (var i = 0; i < tokens.length; i++) {
            units.push(parseUnit(tokens[i]));
        }
        return units;
    }

    function findBraceEnd(text, start) {
        var depth = 0;
        for (var i = start; i < text.length - 1; i++) {
            if (text.charAt(i) === '{' && text.charAt(i + 1) === '{') {
                depth++;
                i++;
            } else if (text.charAt(i) === '}' && text.charAt(i + 1) === '}') {
                depth--;
                i++;
                if (depth === 0) return i + 1;
            }
        }
        return -1;
    }

    function renderExplain(text) {
        var out = '';
        var i = 0;
        while (i < text.length) {
            var ch = text.charAt(i);
            var next = text.charAt(i + 1);

            if (ch === '\\' && '\\{}*`'.indexOf(next) !== -1) {
                out += escapeHtml(next);
                i += 2;
                continue;
            }

            if (ch === '{' && next === '{') {
                var end = findBraceEnd(text, i);
                if (end !== -1) {
                    var inner = text.slice(i + 2, end - 2);
                    var bar = inner.lastIndexOf('|');
                    if (bar !== -1) {
                        var content = inner.slice(0, bar);
                        var classes = inner.slice(bar + 1).trim();
                        out += classes
                            ? '<span class="' + escapeHtml(classes) + '">' + renderExplain(content) + '</span>'
                            : '<span>' + renderExplain(content) + '</span>';
                        i = end;
                        continue;
                    }
                }
            }

            if (ch === '*' && next === '*') {
                var strongEnd = text.indexOf('**', i + 2);
                if (strongEnd !== -1) {
                    out += '<strong>' + renderExplain(text.slice(i + 2, strongEnd)) + '</strong>';
                    i = strongEnd + 2;
                    continue;
                }
            }

            if (ch === '*') {
                var emEnd = text.indexOf('*', i + 1);
                if (emEnd !== -1) {
                    out += '<em>' + renderExplain(text.slice(i + 1, emEnd)) + '</em>';
                    i = emEnd + 1;
                    continue;
                }
            }

            if (ch === '`') {
                var codeEnd = text.indexOf('`', i + 1);
                if (codeEnd !== -1) {
                    out += '<code>' + escapeHtml(text.slice(i + 1, codeEnd)) + '</code>';
                    i = codeEnd + 1;
                    continue;
                }
            }

            out += escapeHtml(ch);
            i++;
        }
        return out;
    }

    function parseBlock(block, fallbackMode) {
        var lines = block.split('\n');
        var first = lines[0].trim();
        var directive = first.match(/^@(sanskrit|sa|explain|cn|ti|plain)$/i);
        var mode = fallbackMode || 'sanskrit';
        if (directive) {
            var name = directive[1].toLowerCase();
            mode =
                name === 'explain' || name === 'cn'
                    ? 'explain'
                    : name === 'ti' || name === 'plain'
                      ? 'plain'
                      : 'sanskrit';
            lines.shift();
        }
        return { mode: mode, text: lines.join(' ').trim() };
    }

    function renderSanskritParagraph(text) {
        var units = parseInput(text);
        var parts = [];
        for (var i = 0; i < units.length; i++) {
            var unit = units[i];
            if (unit.word) {
                parts.push(generateSpan(unit) + unit.punctuation);
            } else if (unit.punctuation) {
                parts.push(unit.punctuation);
            }
        }
        return "<p class='sanskrit TI'>" + parts.join(' ') + '</p>';
    }

    function saf(text) {
        var blocks = String(text || '')
            .replace(/\r\n?/g, '\n')
            .trim()
            .split(/\n\s*\n+/)
            .filter(function (block) {
                return block.trim();
            });

        if (!blocks.length) return '';
        var mode = 'sanskrit';
        return blocks
            .map(function (block) {
                var parsed = parseBlock(block, mode);
                mode = parsed.mode;
                if (parsed.mode === 'explain') {
                    return "<p class='j109 TI'>" + renderExplain(parsed.text) + '</p>';
                }
                if (parsed.mode === 'plain') {
                    return "<p class='TI'>" + renderExplain(parsed.text) + '</p>';
                }
                return renderSanskritParagraph(parsed.text);
            })
            .join('\n');
    }

    saf.parseAnnotation = parseAnnotation;
    global.saf = saf;
})(window);
