'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const safPath = path.join(__dirname, '../external/js/saf.js');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(safPath, 'utf8'), sandbox);
const saf = sandbox.window.saf;

assert.strictEqual(typeof saf, 'function');

const basic = saf(
    'rāmaḥ{Nom f-sg f-m} gacchati{lPred f-Pres f-A f-3 f-sg}.',
);
assert(basic.startsWith("<p class='sanskrit TI'>"));
assert(basic.includes("<span class='Nom'>rāmaḥ</span>"));
assert(basic.includes("<span class='lPred'>gacchati</span>"));
assert(basic.includes("<span class='dwarf'>.Pres</span>"));
assert(basic.includes("<span class='dwarf'>.A</span>"));
assert(basic.includes("<span class='dwarf'>.3</span>"));
assert(basic.includes("<span class='dwarf'>.sg</span>"));
assert(basic.includes("<span class='dwarf'>.m</span>"));

const packed = saf('gacchati{lPred f-Pres-A-3-sg}');
assert(packed.includes("<span class='dwarf'>.Pres</span>"));
assert(packed.includes("<span class='dwarf'>.A</span>"));
assert(packed.includes("<span class='dwarf'>.3</span>"));
assert(packed.includes("<span class='dwarf'>.sg</span>"));
assert(!packed.includes('.Pres-A-3-sg'));

const participle = saf(
    'gacchan{lPred Nom f-Pres f-A f-sg f-m} paśyati{lPred f-Pres f-A f-3 f-sg}।',
);
assert(participle.includes("<span class='lPred Nom'>gacchan</span>"));
assert(participle.includes("<span class='dwarf'>.Pres</span>"));
assert(participle.endsWith('।</p>'));

const indecl = saf('kṛtvā{lAdv f-Conv}');
assert(indecl.includes("<span class='lAdv'>kṛtvā</span>"));
assert(indecl.includes("<span class='dwarf'>.Conv</span>"));

const unknown = saf('x{Foo f-bar}');
assert(unknown.includes("<span class='Foo'>x</span>"));
assert(unknown.includes("<span class='dwarf'>.bar</span>"));

const explain = saf(
    '@explain\nrāmaḥ 是 {{rāma|Nom}}，**现在时**，`code`。\n\n第二段。',
);
assert.strictEqual((explain.match(/<p class='annot-sanskrit TI'>/g) || []).length, 2);
assert(explain.includes('<span class="Nom">rāma</span>'));
assert(explain.includes('<strong>现在时</strong>'));
assert(explain.includes('<code>code</code>'));

const mixed = saf(
    '@sanskrit\nrāmaḥ{Nom f-sg f-m} gacchati{lPred f-Pres f-A f-3 f-sg}.\n\n@explain\n这是解释。',
);
assert.strictEqual((mixed.match(/<p /g) || []).length, 2);
assert(mixed.includes("class='sanskrit TI'"));
assert(mixed.includes("class='annot-sanskrit TI'"));

const plain = saf('@plain\na < b & c');
assert(plain.startsWith("<p class='TI'>"));
assert(plain.includes('a &lt; b &amp; c'));

assert.strictEqual(saf(''), '');
console.log('saf parser tests: OK');
