// iast.js - IAST <-> Devanagari 互转（仅覆盖梵语所需字符集）
// 与 saf.js 同风格：挂到全局，无依赖。
(function (global) {
    'use strict';

    // ---------- IAST -> Devanagari ----------
    var C2 = {
        kh: 'ख', gh: 'घ', ch: 'छ', jh: 'झ',
        'ṭh': 'ठ', 'ḍh': 'ढ', th: 'थ', dh: 'ध', ph: 'फ', bh: 'भ',
    };
    var C1 = {
        k: 'क', g: 'ग', 'ṅ': 'ङ',
        c: 'च', j: 'ज', 'ñ': 'ञ',
        'ṭ': 'ट', 'ḍ': 'ड', 'ṇ': 'ण',
        t: 'त', d: 'द', n: 'न',
        p: 'प', b: 'ब', m: 'म',
        y: 'य', r: 'र', l: 'ल', v: 'व',
        'ś': 'श', 'ṣ': 'ष', s: 'स', h: 'ह',
    };
    var V2 = { ai: 'ऐ', au: 'औ' };
    var V1 = {
        a: 'अ', 'ā': 'आ', i: 'इ', 'ī': 'ई',
        u: 'उ', 'ū': 'ऊ', 'ṛ': 'ऋ', 'ṝ': 'ॠ',
        'ḷ': 'ऌ', 'ḹ': 'ॡ', e: 'ए', o: 'ओ',
    };
    var S2 = { ai: 'ै', au: 'ौ' };
    var S1 = {
        a: '', 'ā': 'ा', i: 'ि', 'ī': 'ी',
        u: 'ु', 'ū': 'ू', 'ṛ': 'ृ', 'ṝ': 'ॄ',
        'ḷ': 'ॢ', 'ḹ': 'ॣ', e: 'े', o: 'ो',
    };

    var VIRAMA = '्';
    var ANUSVARA = 'ं';
    var VISARGA = 'ः';
    var AVAGRAHA = 'ऽ';

    // 词首的 oṃ / oṁ 用合字 ॐ
    var OM_RE = /(^|[\s"'(\[])(oṃ|oṁ)(?=$|[\s.,;:!?|'")\]])/g;

    function match(map2, map1, str, i) {
        var two = str.substr(i, 2);
        if (map2[two] !== undefined) return { len: 2, ch: map2[two] };
        var one = str.charAt(i);
        if (map1[one] !== undefined) return { len: 1, ch: map1[one] };
        return null;
    }

    function toDevanagari(input) {
        var text = String(input == null ? '' : input);
        // 先处理 ॐ，替换为私用占位符，避免被后续规则拆解
        var om = [];
        text = text.replace(OM_RE, function (all, lead, word) {
            om.push(1);
            return lead + '\uE000';
        });

        var out = '';
        var i = 0;
        var n = text.length;
        while (i < n) {
            var ch = text.charAt(i);

            if (ch === '\uE000') { out += 'ॐ'; i += 1; continue; }
            if (ch === 'ṃ' || ch === 'ṁ') { out += ANUSVARA; i += 1; continue; }
            if (ch === 'ḥ') { out += VISARGA; i += 1; continue; }
            if (ch === "'" || ch === '\u2019') { out += AVAGRAHA; i += 1; continue; }

            var cons = match(C2, C1, text, i);
            if (cons) {
                out += cons.ch;
                var j = i + cons.len;
                var vow = match(V2, V1, text, j);
                var sign = match(S2, S1, text, j);
                if (sign && vow) {
                    out += sign.ch;
                    i = j + sign.len;
                } else {
                    out += VIRAMA;
                    i = j;
                }
                continue;
            }

            var ind = match(V2, V1, text, i);
            if (ind) { out += ind.ch; i += ind.len; continue; }

            out += ch;
            i += 1;
        }
        return out;
    }

    // ---------- Devanagari -> IAST ----------
    var RC = {
        'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ṅ',
        'च': 'c', 'छ': 'ch', 'ज': 'j', 'झ': 'jh', 'ञ': 'ñ',
        'ट': 'ṭ', 'ठ': 'ṭh', 'ड': 'ḍ', 'ढ': 'ḍh', 'ण': 'ṇ',
        'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
        'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
        'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
        'श': 'ś', 'ष': 'ṣ', 'स': 's', 'ह': 'h',
    };
    var RV = {
        'अ': 'a', 'आ': 'ā', 'इ': 'i', 'ई': 'ī',
        'उ': 'u', 'ऊ': 'ū', 'ऋ': 'ṛ', 'ॠ': 'ṝ',
        'ऌ': 'ḷ', 'ॡ': 'ḹ', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
    };
    var RS = {
        'ा': 'ā', 'ि': 'i', 'ी': 'ī',
        'ु': 'u', 'ू': 'ū', 'ृ': 'ṛ', 'ॄ': 'ṝ',
        'ॢ': 'ḷ', 'ॣ': 'ḹ', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
    };

    function toIAST(input) {
        var text = String(input == null ? '' : input);
        var out = '';
        var i = 0;
        var n = text.length;
        while (i < n) {
            var ch = text.charAt(i);
            var next = text.charAt(i + 1);

            if (RC[ch] !== undefined) {
                out += RC[ch];
                if (next === VIRAMA) {           // 纯辅音，无元音
                    i += 2;
                } else if (RS[next] !== undefined) {
                    out += RS[next];             // 辅音 + 元音符号
                    i += 2;
                } else {
                    out += 'a';                  // 固有元音 a
                    i += 1;
                }
                continue;
            }
            if (RV[ch] !== undefined) { out += RV[ch]; i += 1; continue; }
            if (ch === ANUSVARA) { out += 'ṃ'; i += 1; continue; }
            if (ch === VISARGA) { out += 'ḥ'; i += 1; continue; }
            if (ch === AVAGRAHA) { out += "'"; i += 1; continue; }
            if (ch === 'ॐ') { out += 'oṃ'; i += 1; continue; }

            out += ch;
            i += 1;
        }
        return out;
    }

    global.IAST = { toDevanagari: toDevanagari, toIAST: toIAST };
})(typeof window !== 'undefined' ? window : this);
