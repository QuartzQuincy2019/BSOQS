// saf.js - 浏览器端 Sanskrit 语法标注解析器
// 花括号内部沿用 laf 的类标注语法；以 f- 开头的类自动成为 dwarf 标签。
(function (global) {
    'use strict';

    var PUNCTUATION_REGEX = /[.,!?;:।॥|]+$/;

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function parseUnit(token) {
        var attrMatch = token.match(/\{([^}]*)\}/);
        var attrStr = attrMatch ? attrMatch[1].trim() : '';
        var word = attrMatch ? token.replace(/\{[^}]*\}/, '').trim() : token.trim();

        var punctuation = '';
        var punctMatch = word.match(PUNCTUATION_REGEX);
        if (punctMatch) {
            punctuation = punctMatch[0];
            word = word.slice(0, -punctuation.length);
        }

        var mainClasses = [];
        var extraTags = [];
        if (attrStr) {
            var attrs = attrStr.split(/\s+/);
            for (var i = 0; i < attrs.length; i++) {
                var attr = attrs[i];
                if (attr.indexOf('f-') === 0) {
                    var values = attr.slice(2).split('-');
                    for (var j = 0; j < values.length; j++) {
                        if (values[j]) extraTags.push(values[j]);
                    }
                } else {
                    mainClasses.push(attr);
                }
            }
        }

        return {
            word: word,
            mainClasses: mainClasses,
            extraTags: extraTags,
            punctuation: punctuation,
        };
    }

    function generateSpan(data) {
        var classAttr =
            data.mainClasses.length > 0
                ? " class='" + escapeHtml(data.mainClasses.join(' ')) + "'"
                : '';
        var html = "<span><span" + classAttr + '>' + escapeHtml(data.word) + '</span>';
        for (var i = 0; i < data.extraTags.length; i++) {
            html += "<span class='dwarf'>." + escapeHtml(data.extraTags[i]) + '</span>';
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
                    return "<p class='annot-sanskrit TI'>" + renderExplain(parsed.text) + '</p>';
                }
                if (parsed.mode === 'plain') {
                    return "<p class='TI'>" + renderExplain(parsed.text) + '</p>';
                }
                return renderSanskritParagraph(parsed.text);
            })
            .join('\n');
    }

    saf.parseUnit = parseUnit;
    global.saf = saf;
})(window);
