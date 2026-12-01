// sanskrit-toggle.js - 为 saf 生成的 <p class="sanskrit"> 加 IAST <-> 天城体 切换按钮
// 依赖 iast.js（window.IAST）
// 1. 只作用于 p.sanskrit：.sanskrit 另兼作行内字体别名，不可一并处理。
// 2. 联锁：切换某梵语块时，其后的讲解块（p.annot-sanskrit）中带 s 类的 span 一同切换。
(function (global) {
    'use strict';

    var BTN = 'sanskrit-toggle';
    var SKIP = '.dwarf, .' + BTN;
    var MARK = '.s';
    var EXPLAIN = 'p.annot-sanskrit'; // saf 产出的梵语讲解段

    // 天城体字母（排除 U+0964 danda、U+0965 双 danda——它们是句末标点，
    // 也会出现在 IAST 文本里，不能当作「已是天城体」的证据）
    var DEVA_RE = /[\u0900-\u0963\u0966-\u097F]/g;
    var LATIN_RE = /[A-Za-z\u00C0-\u024F\u1E00-\u1EFF]/g;

    function detectScript(text) {
        var s = String(text || '');
        var deva = (s.match(DEVA_RE) || []).length;
        var latin = (s.match(LATIN_RE) || []).length;
        return deva > latin ? 'deva' : 'iast';
    }

    function walkText(root, fn) {
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: function (node) {
                var parent = node.parentElement;
                if (parent && parent.closest(SKIP)) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            },
        });
        var nodes = [];
        var node;
        while ((node = walker.nextNode())) nodes.push(node);
        for (var i = 0; i < nodes.length; i++) fn(nodes[i]);
    }

    function convertText(root, target) {
        walkText(root, function (node) {
            node.data =
                target === 'deva'
                    ? global.IAST.toDevanagari(node.data)
                    : global.IAST.toIAST(node.data);
        });
    }

    // 一个梵语块的讲解块：其后、下一个梵语块之前的全部 p.annot-sanskrit
    function explainBlocksFor(el) {
        var out = [];
        var sib = el.nextElementSibling;
        while (sib) {
            if (sib.matches && sib.matches('p.sanskrit')) break;
            if (sib.matches && sib.matches(EXPLAIN)) out.push(sib);
            sib = sib.nextElementSibling;
        }
        return out;
    }

    function addButton(el) {
        var old = el.querySelector('.' + BTN);
        if (old) old.remove();
        var label = el.dataset.sanskritScript === 'deva' ? 'IAST' : '天城体';
        var button = document.createElement('button');
        button.type = 'button';
        button.className = BTN;
        button.textContent = label;
        button.title = '切换 IAST / 天城体';
        button.setAttribute('aria-label', button.title);
        el.appendChild(button);
    }

    function initElement(el) {
        if (el.dataset.sanskritReady === '1') return;
        el.dataset.sanskritReady = '1';
        el._sanskritSaved = el.innerHTML;
        var source = detectScript(el.textContent || '');
        el.dataset.sanskritSource = source;
        el.dataset.sanskritScript = source;
        addButton(el);
    }

    function applyExplain(block, target, source) {
        if (block._sanskritSaved === undefined) {
            block._sanskritSaved = block.innerHTML;
            block.dataset.sanskritSource = source;
        }
        block.innerHTML = block._sanskritSaved;
        if (target !== source) {
            var spans = block.querySelectorAll(MARK);
            for (var i = 0; i < spans.length; i++) convertText(spans[i], target);
        }
        block.dataset.sanskritScript = target;
    }

    function toggle(el) {
        if (el.dataset.sanskritReady !== '1') return;
        var source = el.dataset.sanskritSource;
        var target = el.dataset.sanskritScript === 'deva' ? 'iast' : 'deva';

        el.innerHTML = el._sanskritSaved;
        if (target !== source) convertText(el, target);
        el.dataset.sanskritScript = target;
        addButton(el);

        var blocks = explainBlocksFor(el);
        for (var i = 0; i < blocks.length; i++) {
            applyExplain(blocks[i], target, source);
        }
    }

    function scan() {
        var list = document.querySelectorAll('p.sanskrit');
        for (var i = 0; i < list.length; i++) initElement(list[i]);
    }

    var pending = 0;
    function scheduleScan() {
        if (pending) return;
        pending = window.setTimeout(function () {
            pending = 0;
            scan();
        }, 80);
    }

    function bind() {
        document.addEventListener('click', function (event) {
            var button = event.target.closest
                ? event.target.closest('.' + BTN)
                : null;
            if (!button) return;
            var el = button.closest('p.sanskrit');
            if (!el) return;
            event.preventDefault();
            toggle(el);
        });

        if (typeof MutationObserver === 'function') {
            new MutationObserver(scheduleScan).observe(document.body, {
                childList: true,
                subtree: true,
            });
        }
        scan();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bind);
    } else {
        bind();
    }

    global.SanskritToggle = { init: scan, toggle: toggle, explainBlocksFor: explainBlocksFor };
})(typeof window !== 'undefined' ? window : this);
