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

const noun = saf('rāmaḥ{n.Nom.sg.m} gacchati{verb.Pres.A.3.sg}.');
assert(noun.startsWith("<p class='sanskrit TI'>"));
assert(noun.includes("data-block='noun'"));
assert(noun.includes("data-coords='Nom.sg.m'"));
assert(noun.includes("class='saf-word saf-noun"));
assert(noun.includes("class='saf-word saf-verb"));
assert(noun.includes("<span class='dwarf'>.Pres</span>"));
assert(noun.includes("<span class='dwarf'>.3</span>"));
assert(noun.includes("<span class='dwarf'>.sg</span>"));

const participle = saf(
    'gacchan{participle.Pres.A.Nom.sg.m} paśyati{verb.Pres.A.3.sg}।',
);
assert(participle.includes("data-block='participle'"));
assert(participle.includes("data-coords='Pres.A.Nom.sg.m'"));
assert(participle.includes('saf-participle'));
assert(participle.includes('saf-coord-Nom'));
assert(participle.endsWith('।</p>'));

const indecl = saf('kṛtvā{indecl.Conv}');
assert(indecl.includes("data-block='indecl'"));
assert(indecl.includes("data-coords='Conv'"));
assert(indecl.includes('saf-indecl'));

const restricted = saf('ās{verb.Pres.*A.3.sg}');
assert(restricted.includes("data-coords='Pres.*A.3.sg'"));
assert(restricted.includes('saf-coord-starA'));

const invalid = saf('x{verb.Pres}');
assert(invalid.includes('saf-invalid'));
assert(invalid.includes("data-error='verb 需要 4 个坐标"));

const explain = saf(
    '@explain\nrāmaḥ 是 {{rāma|Nom}}，**现在时**，`code`。\n\n第二段。',
);
assert.strictEqual((explain.match(/<p class='j109 TI'>/g) || []).length, 2);
assert(explain.includes('<span class="Nom">rāma</span>'));
assert(explain.includes('<strong>现在时</strong>'));
assert(explain.includes('<code>code</code>'));

const mixed = saf(
    '@sanskrit\nrāmaḥ{n.Nom.sg.m} gacchati{verb.Pres.A.3.sg}.\n\n@explain\n这是解释。',
);
assert.strictEqual((mixed.match(/<p /g) || []).length, 2);
assert(mixed.includes("class='sanskrit TI'"));
assert(mixed.includes("class='j109 TI'"));

const plain = saf('@plain\na < b & c');
assert(plain.startsWith("<p class='TI'>"));
assert(plain.includes('a &lt; b &amp; c'));

assert.strictEqual(saf(''), '');
console.log('saf parser tests: OK');
