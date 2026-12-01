'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const lafPath = path.join(__dirname, '../external/js/laf.js');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(lafPath, 'utf8'), sandbox);
const laf = sandbox.window.laf;

assert.strictEqual(typeof laf, 'function');

const latin = laf('Gallia{Nom l-f} est{lPred l-Ind l-Pres}.');
assert(latin.startsWith("<p class='latin TI'>"));
assert(latin.includes("<span class='Nom'>Gallia</span>"));
assert(latin.includes("<span class='dwarf'>.f</span>"));
assert(latin.includes("<span class='lPred'>est</span>"));

const explain = laf(
    '@explain\nGallia 作主语，{{宾格|Acc}}；{{完成时{{.Perf|dwarf}}|emphasis}}；**主动**、*斜体*、`code`。',
);
assert(explain.startsWith("<p class='annot-latin TI'>"));
assert(explain.includes('<span class="Acc">宾格</span>'));
assert(explain.includes('<span class="emphasis">完成时<span class="dwarf">.Perf</span></span>'));
assert(explain.includes('<strong>主动</strong>'));
assert(explain.includes('<em>斜体</em>'));
assert(explain.includes('<code>code</code>'));

const mixed = laf('@latin\nGallia{Nom} est.\n\n@explain\nGallia 作主语。');
assert.strictEqual((mixed.match(/<p /g) || []).length, 2);
assert(mixed.includes("class='latin TI'"));
assert(mixed.includes("class='annot-latin TI'"));

const plain = laf('@plain\na < b & c');
assert(plain.startsWith("<p class='TI'>"));
assert(plain.includes('a &lt; b &amp; c'));

const inherited = laf('@explain\n第一段。\n\n第二段。');
assert.strictEqual((inherited.match(/<p class='annot-latin TI'>/g) || []).length, 2);

assert.strictEqual(laf(''), '');
console.log('laf extended parser tests: OK');
