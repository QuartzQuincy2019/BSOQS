// laf.js - 浏览器端 Latin 解析器（外层 <span>，整体包裹 <p>）
(function(global) {
    'use strict';

    var PUNCTUATION_REGEX = /[.,!?;:]+$/;

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     * 解析一个单元 token（可能包含花括号）
     * 支持 {attr...}word 或 word{attr...}
     */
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
                if (attr.startsWith('l-')) {
                    extraTags.push(attr.slice(2));
                } else {
                    mainClasses.push(attr);
                }
            }
        }

        return { word: word, mainClasses: mainClasses, extraTags: extraTags, punctuation: punctuation };
    }

    /**
     * 生成单个外层 <span> 的 HTML（内部含主 <span> 和附加 <span>）
     */
    function generateSpan(data) {
        var classAttr = data.mainClasses.length > 0 ? " class='" + escapeHtml(data.mainClasses.join(' ')) + "'" : '';
        var html = "<span><span" + classAttr + ">" + escapeHtml(data.word) + "</span>";
        for (var i = 0; i < data.extraTags.length; i++) {
            html += "<span class='dwarf'>." + escapeHtml(data.extraTags[i]) + "</span>";
        }
        html += '</span>';
        return html;
    }

    /**
     * 解析整个输入文本，提取所有单元
     */
    function parseInput(text) {
        var tokens = text.match(/(?:[^\s{}]*\{[^}]*\}[^\s]*)|(?:[^\s{}]+)/g) || [];
        var units = [];
        for (var i = 0; i < tokens.length; i++) {
            units.push(parseUnit(tokens[i]));
        }
        return units;
    }

    /**
     * 查找嵌套的 {{...}} 结束位置。
     */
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

    /**
     * 讲解文本的行内样式：
     *   {{文本|Class}}        -> <span class="Class">文本</span>
     *   **文本**              -> <strong>文本</strong>
     *   *文本*                -> <em>文本</em>
     *   `文本`                -> <code>文本</code>
     * 类名统一放在 | 后面，文本在前；支持 {{...}} 嵌套。
     */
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
        var directive = first.match(/^@(latin|la|explain|cn|ti|plain)$/i);
        var mode = fallbackMode || 'latin';
        if (directive) {
            var name = directive[1].toLowerCase();
            mode = name === 'explain' || name === 'cn'
                ? 'explain'
                : name === 'ti' || name === 'plain'
                    ? 'plain'
                    : 'latin';
            lines.shift();
        }
        return {
            mode: mode,
            text: lines.join(' ').trim(),
        };
    }

    function renderLatinParagraph(text) {
        var units = parseInput(text);
        var parts = [];
        for (var i = 0; i < units.length; i++) {
            if (units[i].word) {
                parts.push(generateSpan(units[i]) + units[i].punctuation);
            } else if (units[i].punctuation) {
                parts.push(units[i].punctuation);
            }
        }
        return "<p class='latin TI'>" + parts.join(' ') + "</p>";
    }

    /**
     * 主函数：解析一个或多个段落。
     *
     * 默认是拉丁标注段落；以 @explain 或 @cn 开头的段落会生成
     * <p class='annot-latin TI'>，并支持讲解文本的行内样式。
     * @param {string} text - 输入文本
     * @returns {string} HTML 字符串
     */
    function laf(text) {
        var blocks = String(text || '')
            .replace(/\r\n?/g, '\n')
            .trim()
            .split(/\n\s*\n+/)
            .filter(function (block) { return block.trim(); });

        if (!blocks.length) return '';

        var mode = 'latin';
        return blocks.map(function (block) {
            var parsed = parseBlock(block, mode);
            mode = parsed.mode;
            if (parsed.mode === 'explain') {
                return "<p class='annot-latin TI'>" + renderExplain(parsed.text) + '</p>';
            }
            if (parsed.mode === 'plain') {
                return "<p class='TI'>" + renderExplain(parsed.text) + '</p>';
            }
            return renderLatinParagraph(parsed.text);
        }).join('\n');
    }

    // 暴露到全局
    global.laf = laf;

})(window);