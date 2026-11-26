'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const readline = require('readline');

const root = path.resolve(__dirname, '../..');
const blogsFile = path.join(root, 'blogs/blogs.js');
const samplesDir = path.join(root, 'docs/samples');
const testFile = path.join(root, 'tools/v2/test.js');

function fail(message) {
    console.error('[error] ' + message);
    process.exit(1);
}

function validId(id) {
    return /^[A-Za-z0-9_-]+$/.test(id || '');
}

function v2Path(id) {
    return path.join(samplesDir, id + '.v2.md');
}

// Scan JS for matching brace pairs, ignoring strings and comments.
function bracePairs(text) {
    const stack = [];
    const pairs = [];
    let state = 'normal';
    let quote = '';
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        const n = text[i + 1];
        if (state === 'line') {
            if (c === '\n') state = 'normal';
            continue;
        }
        if (state === 'block') {
            if (c === '*' && n === '/') { state = 'normal'; i++; }
            continue;
        }
        if (state === 'string') {
            if (c === '\\') { i++; continue; }
            if (c === quote) state = 'normal';
            continue;
        }
        if (c === '/' && n === '/') { state = 'line'; i++; continue; }
        if (c === '/' && n === '*') { state = 'block'; i++; continue; }
        if (c === '"' || c === "'" || c === '`') { state = 'string'; quote = c; continue; }
        if (c === '{') stack.push(i);
        else if (c === '}') {
            const start = stack.pop();
            if (start !== undefined) pairs.push([start, i]);
        }
    }
    return pairs;
}

function legacyRange(text, id) {
    const re = new RegExp('\\bid\\s*:\\s*(["\'])' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\1');
    const match = re.exec(text);
    if (!match) return null;
    const pairs = bracePairs(text).filter(([s, e]) => s <= match.index && e >= match.index);
    if (!pairs.length) return null;
    return pairs.sort((a, b) => (a[1] - a[0]) - (b[1] - b[0]))[0];
}

function removeLegacyBlog(text, id) {
    const range = legacyRange(text, id);
    if (!range) return { text, removed: false };
    let [start, end] = range;
    const lineStart = text.lastIndexOf('\n', start) + 1;
    if (/^[ \t]*$/.test(text.slice(lineStart, start))) start = lineStart;
    let pos = end + 1;
    if (text[pos] === ',') pos++;
    while (text[pos] === ' ' || text[pos] === '\t') pos++;
    if (text[pos] === '\r') pos++;
    if (text[pos] === '\n') pos++;
    return { text: text.slice(0, start) + text.slice(pos), removed: true };
}

function replaceLegacyTitle(text, id, title) {
    const range = legacyRange(text, id);
    if (!range) return { text, replaced: false };
    const [start, end] = range;
    const body = text.slice(start, end + 1);
    const replaced = body.replace(/title:\s*(["'])(?:\\.|(?!\1).)*\1/, 'title: ' + JSON.stringify(title));
    if (replaced === body) return { text, replaced: false };
    return { text: text.slice(0, start) + replaced + text.slice(end + 1), replaced: true };
}

function writeAndSyntaxCheck(file, text) {
    fs.writeFileSync(file, text, 'utf8');
    try {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (error) {
        console.error('[error] syntax check failed for ' + file);
        if (error.stderr) console.error(error.stderr.toString());
        process.exit(1);
    }
}

function syntaxOk(text) {
    const temp = path.join(os.tmpdir(), 'bs-test-' + process.pid + '-' + Date.now() + '.js');
    try {
        fs.writeFileSync(temp, text, 'utf8');
        execFileSync(process.execPath, ['--check', temp], { stdio: 'pipe' });
        return true;
    } catch (error) {
        return false;
    } finally {
        try { fs.unlinkSync(temp); } catch (error) { /* ignore */ }
    }
}

// Remove simple single-line fixture tests left behind by a deletion.
// If a line also contains another fixture's variables, leave everything untouched.
function removeTestReferences(text, id) {
    const sourceNeedle = 'docs/samples/' + id + '.v2.md';
    const lines = text.split(/\r?\n/);
    const fileLine = lines.findIndex(line => line.includes(sourceNeedle) && line.includes('path.join'));
    if (fileLine < 0) return { removed: false, reason: 'no fixture entry' };

    const keyMatch = lines[fileLine].match(/^\s*([A-Za-z_$][\w$]*)\s*:/);
    if (!keyMatch) return { removed: false, reason: 'fixture key not found' };
    const key = keyMatch[1];

    const declaration = lines.findIndex(line => {
        const re = new RegExp('\\bconst\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*parseDocument\\(fs\\.readFileSync\\(files\\.' + key + '\\b');
        return re.test(line);
    });
    if (declaration < 0) return { removed: false, reason: 'fixture declaration not found' };
    const docVar = lines[declaration].match(/\bconst\s+([A-Za-z_$][\w$]*)\s*=/)[1];

    const renderDeclaration = lines.findIndex(line => {
        const re = new RegExp('\\bconst\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*renderDocument\\(' + docVar + '\\)');
        return re.test(line);
    });
    const htmlVar = renderDeclaration >= 0
        ? lines[renderDeclaration].match(/\bconst\s+([A-Za-z_$][\w$]*)\s*=/)[1]
        : null;

    const knownVars = new Set();
    for (const line of lines) {
        let match = line.match(/\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*(?:parseDocument|renderDocument)\(/);
        if (match) knownVars.add(match[1]);
    }
    const targetVars = new Set([docVar, htmlVar].filter(Boolean));
    const remove = new Set([fileLine, declaration]);
    if (renderDeclaration >= 0) remove.add(renderDeclaration);

    for (let i = 0; i < lines.length; i++) {
        if (remove.has(i)) continue;
        const line = lines[i];
        if (line.includes(docVar) || (htmlVar && line.includes(htmlVar))) {
            if (/^\s*console\.log\(/.test(line)) {
                remove.add(i);
                continue;
            }
            const otherVars = [...knownVars].filter(v => {
                if (targetVars.has(v)) return false;
                return new RegExp('\\b' + v + '\\b').test(line);
            });
            if (otherVars.length) {
                return {
                    removed: false,
                    reason: 'shared test line with ' + otherVars.join(', '),
                };
            }
            remove.add(i);
        } else if (new RegExp('^\\s*console\\.log\\([^\\n]*\\b' + key + '\\b').test(line)) {
            remove.add(i);
        }
    }

    const updated = lines.filter((line, index) => !remove.has(index)).join('\n');
    if (!syntaxOk(updated)) return { removed: false, reason: 'syntax check failed' };
    return { removed: true, text: updated };
}

function deleteBlog(id) {
    if (!validId(id)) fail('invalid blog id');
    const sample = v2Path(id);
    const hadSample = fs.existsSync(sample);
    let text = fs.readFileSync(blogsFile, 'utf8');
    const result = removeLegacyBlog(text, id);
    if (!hadSample && !result.removed) fail('blog not found: ' + id);

    if (hadSample) fs.unlinkSync(sample);
    if (result.removed) writeAndSyntaxCheck(blogsFile, result.text);

    const testText = fs.existsSync(testFile) ? fs.readFileSync(testFile, 'utf8') : '';
    let testRef = testText.includes("'" + id + "'") || testText.includes('"' + id + '"');
    if (testRef) {
        const cleaned = removeTestReferences(testText, id);
        if (cleaned.removed) {
            writeAndSyntaxCheck(testFile, cleaned.text);
            testRef = false;
            console.log('removed test references: yes');
        } else {
            console.log('test cleanup skipped: ' + cleaned.reason);
        }
    }
    console.log('deleted sample: ' + (hadSample ? 'yes' : 'no'));
    console.log('deleted legacy entry: ' + (result.removed ? 'yes' : 'no'));
    if (fs.existsSync(path.join(root, 'external', id + '.html'))) {
        console.log('note: external/' + id + '.html is now orphaned');
    }
    if (testRef) {
        console.log('warning: tools/v2/test.js still references this id');
        process.exitCode = 2;
    }
}

function changeTitle(id, title) {
    if (!validId(id)) fail('invalid blog id');
    const sample = v2Path(id);
    if (!fs.existsSync(sample)) fail('v2 source not found: docs/samples/' + id + '.v2.md');
    title = String(title || '').trim();
    if (!title) fail('title is empty');
    if (/[\r\n]/.test(title)) fail('title must be one line');

    let text = fs.readFileSync(sample, 'utf8');
    const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!front) fail('frontmatter not found');
    const titleLine = /^title:\s*.*$/m;
    if (!titleLine.test(front[1])) fail('title field not found in frontmatter');
    const updatedFront = front[1].replace(titleLine, 'title: ' + JSON.stringify(title));
    const updated = text.replace(front[1], updatedFront);
    fs.writeFileSync(sample, updated, 'utf8');
    console.log('updated title in docs/samples/' + id + '.v2.md');

    const legacy = fs.readFileSync(blogsFile, 'utf8');
    const legacyResult = replaceLegacyTitle(legacy, id, title);
    if (legacyResult.replaced) {
        writeAndSyntaxCheck(blogsFile, legacyResult.text);
        console.log('updated legacy title in blogs/blogs.js');
    }
}

function promptTitle(id) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question('New title: ', answer => {
        rl.close();
        changeTitle(id, answer);
    });
}

const cmd = process.argv[2];
if (require.main === module) {
    if (cmd === 'delete') {
        deleteBlog(process.argv[3]);
    } else if (cmd === 'title') {
        if (process.argv[4] !== undefined) changeTitle(process.argv[3], process.argv[4]);
        else promptTitle(process.argv[3]);
    } else {
        console.log('Usage:');
        console.log('  node tools/v2/admin.js delete <id>');
        console.log('  node tools/v2/admin.js title <id> [new title]');
        process.exit(1);
    }
}

module.exports = { bracePairs, legacyRange, removeLegacyBlog, replaceLegacyTitle, removeTestReferences };
