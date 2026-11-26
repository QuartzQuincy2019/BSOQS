'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { parseDocument, parseInline } = require('./parser');
const { renderDocument, renderInline } = require('./render');

const root = path.resolve(__dirname, '../..');
const files = {
  h107: path.join(root, 'docs/samples/h107.v2.md'),
  sample: path.join(root, 'docs/samples/SampleParadigmsOfTrilateralVerbs.v2.md'),
  k111: path.join(root, 'docs/samples/k111.v2.md'),
  j110: path.join(root, 'docs/samples/j110.v2.md'),
  j109: path.join(root, 'docs/samples/j109.v2.md'),
  epilogue: path.join(root, 'docs/samples/Epilogue.v2.md'),
  tighnari: path.join(root, 'docs/samples/TighnariPronunciation.v2.md'),
  zhishu: path.join(root, 'docs/samples/ZhiShuSheng.v2.md'),
  myfirst: path.join(root, 'docs/samples/MyFirstPost.v2.md'),
  jijia: path.join(root, 'docs/samples/JiJiaChenBaYueShiSiZiShiTianXiang.v2.md'),
  ggggs: path.join(root, 'docs/samples/GGGGSStopUpdateNotice.v2.md'),
  mouban: path.join(root, 'docs/samples/MouBanHuiLaDingYuJieXi.v2.md'),
  mjd: path.join(root, 'docs/samples/MJDDateConversionTable.v2.md'),
  calendar: path.join(root, 'docs/samples/AboutBlogSpaceCalendar.v2.md'),
  ganying: path.join(root, 'docs/samples/GanYing.v2.md'),
  lading: path.join(root, 'docs/samples/LaDingYuFaYinYaoLing.v2.md'),
  buzhu: path.join(root, 'docs/samples/BuZhuDongCi.v2.md'),
  debug: path.join(root, 'docs/samples/Debug.v2.md'),
  baige: path.join(root, 'docs/samples/BaiGeZhiShi.v2.md'),
  participle: path.join(root, 'docs/samples/ParticipleSystemOfLatin.v2.md'),
  columbina: path.join(root, 'docs/samples/AboutColumbinaHyposelenia.v2.md'),
  theme: path.join(root, 'docs/samples/TheThemeSongOfNodKrai.v2.md'),
  rules: path.join(root, 'docs/samples/BlogSpaceEditRules.v2.md'),
  kaimi: path.join(root, 'docs/samples/KaiMiSiQiGuoMingRenMingDan.v2.md'),
  dex: path.join(root, 'docs/samples/Dex.v2.md'),
  xingan: path.join(root, 'docs/samples/XinGanZhiFa.v2.md'),
  g106: path.join(root, 'docs/samples/g106.v2.md'),
  newrules: path.join(root, 'docs/samples/NewBlogEditRules.v2.md'),
};

function walk(node, fn) {
  if (!node || typeof node !== 'object') return;
  fn(node);
  if (Array.isArray(node.blocks)) node.blocks.forEach(n => walk(n, fn));
  if (Array.isArray(node.children)) node.children.forEach(n => walk(n, fn));
  if (Array.isArray(node.items)) node.items.forEach(n => walk(n, fn));
  if (Array.isArray(node.header)) node.header.cells.forEach(n => walk(n, fn));
  if (Array.isArray(node.rows)) node.rows.forEach(r => r.cells.forEach(n => walk(n, fn)));
  if (Array.isArray(node.caption)) node.caption.forEach(n => walk(n, fn));
}

function count(blocks, type) {
  let n = 0;
  for (const b of blocks) {
    if (b.type === type) n++;
    if (b.children) n += count(b.children, type);
  }
  return n;
}

const h107 = parseDocument(fs.readFileSync(files.h107, 'utf8'));
const sample = parseDocument(fs.readFileSync(files.sample, 'utf8'));
const k111 = parseDocument(fs.readFileSync(files.k111, 'utf8'));
const j110 = parseDocument(fs.readFileSync(files.j110, 'utf8'));
const j109 = parseDocument(fs.readFileSync(files.j109, 'utf8'));
const epilogue = parseDocument(fs.readFileSync(files.epilogue, 'utf8'));
const tighnari = parseDocument(fs.readFileSync(files.tighnari, 'utf8'));
const zhishu = parseDocument(fs.readFileSync(files.zhishu, 'utf8'));
const myfirst = parseDocument(fs.readFileSync(files.myfirst, 'utf8'));
const jijia = parseDocument(fs.readFileSync(files.jijia, 'utf8'));
const ggggs = parseDocument(fs.readFileSync(files.ggggs, 'utf8'));
const mouban = parseDocument(fs.readFileSync(files.mouban, 'utf8'));
const mjd = parseDocument(fs.readFileSync(files.mjd, 'utf8'));
const calendar = parseDocument(fs.readFileSync(files.calendar, 'utf8'));
const ganying = parseDocument(fs.readFileSync(files.ganying, 'utf8'));
const lading = parseDocument(fs.readFileSync(files.lading, 'utf8'));
const buzhu = parseDocument(fs.readFileSync(files.buzhu, 'utf8'));
const debug = parseDocument(fs.readFileSync(files.debug, 'utf8'));
const baige = parseDocument(fs.readFileSync(files.baige, 'utf8'));
const participle = parseDocument(fs.readFileSync(files.participle, 'utf8'));
const columbina = parseDocument(fs.readFileSync(files.columbina, 'utf8'));
const theme = parseDocument(fs.readFileSync(files.theme, 'utf8'));
const rules = parseDocument(fs.readFileSync(files.rules, 'utf8'));
const kaimi = parseDocument(fs.readFileSync(files.kaimi, 'utf8'));
const dex = parseDocument(fs.readFileSync(files.dex, 'utf8'));
const xingan = parseDocument(fs.readFileSync(files.xingan, 'utf8'));
const g106 = parseDocument(fs.readFileSync(files.g106, 'utf8'));
const newrules = parseDocument(fs.readFileSync(files.newrules, 'utf8'));

assert.strictEqual(h107.meta.id, 'h107');
assert.strictEqual(h107.meta.format, 2);
assert.strictEqual(count(h107.blocks, 'heading'), 16);
assert.strictEqual(count(h107.blocks, 'table'), 5);
assert.strictEqual(count(h107.blocks, 'quote'), 5);
assert.strictEqual(count(h107.blocks, 'image'), 10);

let h107Rows = 0;
walk(h107, n => { if (n.type === 'table') h107Rows += (n.header ? 1 : 0) + n.rows.length; });
assert.strictEqual(h107Rows, 83);

assert.strictEqual(sample.meta.id, 'SampleParadigmsOfTrilateralVerbs');
assert.strictEqual(count(sample.blocks, 'heading'), 7);
assert.strictEqual(count(sample.blocks, 'table'), 10);
assert.strictEqual(count(sample.blocks, 'columns'), 4);
assert.strictEqual(count(sample.blocks, 'list'), 7);
let orderedLists = 0;
walk(sample, n => { if (n.type === 'list' && n.ordered) orderedLists++; });
assert.strictEqual(orderedLists, 1);

assert.strictEqual(k111.meta.id, 'k111');
assert.strictEqual(k111.meta.format, 2);
assert.strictEqual(count(k111.blocks, 'paragraph'), 2);
assert.strictEqual(count(k111.blocks, 'heading'), 0);

for (const doc of [j110, j109]) {
  assert.strictEqual(doc.meta.format, 2);
  assert.strictEqual(count(doc.blocks, 'paragraph'), 3);
  assert.strictEqual(count(doc.blocks, 'strong'), 1);
  assert.strictEqual(count(doc.blocks, 'link'), 2);
}
assert.strictEqual(epilogue.meta.id, 'Epilogue');
assert.strictEqual(count(epilogue.blocks, 'paragraph'), 1);
assert.strictEqual(count(epilogue.blocks, 'br'), 1);

assert.strictEqual(tighnari.meta.id, 'TighnariPronunciation');
assert.strictEqual(count(tighnari.blocks, 'paragraph'), 13);
assert.strictEqual(count(tighnari.blocks, 'heading'), 1);
assert.strictEqual(count(tighnari.blocks, 'code'), 5);
let araSpans = 0;
let naskhSpans = 0;
walk(tighnari, node => {
  if (node.type === 'span' && node.attrs) {
    if (node.attrs.classes.includes('ara')) araSpans++;
    if (node.attrs.classes.includes('naskh')) naskhSpans++;
  }
});
assert.strictEqual(araSpans, 8);
assert.strictEqual(naskhSpans, 3);

assert.strictEqual(zhishu.meta.id, 'ZhiShuSheng');
assert.strictEqual(count(zhishu.blocks, 'container'), 1);
assert.strictEqual(count(zhishu.blocks, 'heading'), 4);
assert.strictEqual(count(zhishu.blocks, 'br'), 14);
assert.strictEqual(count(zhishu.blocks, 'span'), 2);

assert.strictEqual(myfirst.meta.id, 'MyFirstPost');
assert.strictEqual(count(myfirst.blocks, 'paragraph'), 7);
assert.strictEqual(count(myfirst.blocks, 'image'), 1);
assert.strictEqual(count(myfirst.blocks, 'link'), 6);
assert.strictEqual(count(myfirst.blocks, 'code'), 3);
assert.strictEqual(count(myfirst.blocks, 'codeComponent'), 1);
assert.strictEqual(count(myfirst.blocks, 'raw'), 1);

assert.strictEqual(jijia.meta.id, 'JiJiaChenBaYueShiSiZiShiTianXiang');
assert.strictEqual(count(jijia.blocks, 'container'), 1);
assert.strictEqual(count(jijia.blocks, 'paragraph'), 9);
assert.strictEqual(count(jijia.blocks, 'list'), 1);
assert.strictEqual(count(jijia.blocks, 'strong'), 2);

assert.strictEqual(ggggs.meta.id, 'GGGGSStopUpdateNotice');
assert.strictEqual(count(ggggs.blocks, 'paragraph'), 7);
assert.strictEqual(mouban.meta.id, 'MouBanHuiLaDingYuJieXi');
assert.strictEqual(count(mouban.blocks, 'quote'), 1);
assert.strictEqual(count(mouban.blocks, 'heading'), 7);
assert.strictEqual(count(mouban.blocks, 'paragraph'), 11);

assert.strictEqual(mjd.meta.id, 'MJDDateConversionTable');
assert.strictEqual(count(mjd.blocks, 'paragraph'), 3);
assert.strictEqual(count(mjd.blocks, 'table'), 3);
let mjdRows = 0;
walk(mjd, node => { if (node.type === 'table') mjdRows += (node.header ? 1 : 0) + node.rows.length; });
assert.strictEqual(mjdRows, 32);

assert.strictEqual(calendar.meta.id, 'AboutBlogSpaceCalendar');
assert.strictEqual(count(calendar.blocks, 'heading'), 5);
assert.strictEqual(count(calendar.blocks, 'paragraph'), 11);
assert.strictEqual(count(calendar.blocks, 'list'), 2);
assert.strictEqual(count(calendar.blocks, 'quote'), 1);
let calendarItems = 0;
walk(calendar, node => { if (node.type === 'list') calendarItems += node.items.length; });
assert.strictEqual(calendarItems, 15);

assert.strictEqual(ganying.meta.id, 'GanYing');
assert.strictEqual(count(ganying.blocks, 'container'), 1);
assert.strictEqual(count(ganying.blocks, 'heading'), 2);
assert.strictEqual(count(ganying.blocks, 'paragraph'), 10);
assert.strictEqual(count(ganying.blocks, 'image'), 1);

assert.strictEqual(lading.meta.id, 'LaDingYuFaYinYaoLing');
assert.strictEqual(count(lading.blocks, 'paragraph'), 12);
assert.strictEqual(count(lading.blocks, 'quote'), 2);
assert.strictEqual(count(lading.blocks, 'strong'), 8);
assert.strictEqual(count(lading.blocks, 'em'), 1);

assert.strictEqual(buzhu.meta.id, 'BuZhuDongCi');
const buzhuCounts = {};
walk(buzhu, n => { if (n.type) buzhuCounts[n.type] = (buzhuCounts[n.type] || 0) + 1; });
assert.strictEqual(buzhuCounts.heading, 5);
assert.strictEqual(buzhuCounts.paragraph, 23);
assert.strictEqual(buzhuCounts.list, 5);
assert.strictEqual(buzhuCounts.quote, 5);
assert.strictEqual(buzhuCounts.table, 1);
let buzhuItems = 0;
walk(buzhu, n => { if (n.type === 'list') buzhuItems += n.items.length; });
assert.strictEqual(buzhuItems, 20);

assert.strictEqual(debug.meta.id, 'Debug');
assert.strictEqual(count(debug.blocks, 'table'), 1);
assert.strictEqual(count(debug.blocks, 'quote'), 1);
assert.strictEqual(count(debug.blocks, 'list'), 1);
assert.strictEqual(count(debug.blocks, 'paragraph'), 4);
let debugRows = 0;
walk(debug, n => { if (n.type === 'table') debugRows += n.rows.length; });
assert.strictEqual(debugRows, 4);

assert.strictEqual(baige.meta.id, 'BaiGeZhiShi');
const baigeCounts = {};
walk(baige, n => { if (n.type) baigeCounts[n.type] = (baigeCounts[n.type] || 0) + 1; });
assert.strictEqual(baigeCounts.quote, 19);
assert.strictEqual(baigeCounts.list, 2);
assert.strictEqual(baigeCounts.hr, 18);
assert.strictEqual(baigeCounts.em, 19);
assert.strictEqual(baigeCounts.code, 16);
let baigeItems = 0;
walk(baige, n => { if (n.type === 'list') baigeItems += n.items.length; });
assert.strictEqual(baigeItems, 10);

assert.strictEqual(participle.meta.id, 'ParticipleSystemOfLatin');
const participleCounts = {};
walk(participle, n => { if (n.type) participleCounts[n.type] = (participleCounts[n.type] || 0) + 1; });
assert.strictEqual(participleCounts.heading, 15);
assert.strictEqual(participleCounts.paragraph, 85);
assert.strictEqual(participleCounts.list, 2);
assert.strictEqual(participleCounts.quote, 18);
let participleItems = 0;
walk(participle, n => { if (n.type === 'list') participleItems += n.items.length; });
assert.strictEqual(participleItems, 8);

assert.strictEqual(columbina.meta.id, 'AboutColumbinaHyposelenia');
const columbinaCounts = {};
walk(columbina, n => { if (n.type) columbinaCounts[n.type] = (columbinaCounts[n.type] || 0) + 1; });
assert.strictEqual(columbinaCounts.heading, 10);
assert.strictEqual(columbinaCounts.paragraph, 80);
assert.strictEqual(columbinaCounts.quote, 10);
assert.strictEqual(columbinaCounts.container, 1);
assert.strictEqual(columbinaCounts.strong, 9);
assert.strictEqual(columbinaCounts.em, 7);

assert.strictEqual(theme.meta.id, 'TheThemeSongOfNodKrai');
const themeCounts = {};
walk(theme, n => { if (n.type) themeCounts[n.type] = (themeCounts[n.type] || 0) + 1; });
assert.strictEqual(themeCounts.heading, 5);
assert.strictEqual(themeCounts.paragraph, 143);
assert.strictEqual(themeCounts.quote, 38);

assert.strictEqual(rules.meta.id, 'BlogSpaceEditRules');
const rulesCounts = {};
walk(rules, n => { if (n.type) rulesCounts[n.type] = (rulesCounts[n.type] || 0) + 1; });
assert.strictEqual(rulesCounts.heading, 8);
assert.strictEqual(rulesCounts.paragraph, 54);
assert.strictEqual(rulesCounts.list, 2);
assert.strictEqual(rulesCounts.code, 175);
let rulesItems = 0;
walk(rules, n => { if (n.type === 'list') rulesItems += n.items.length; });
assert.strictEqual(rulesItems, 14);

assert.strictEqual(kaimi.meta.id, 'KaiMiSiQiGuoMingRenMingDan');
const kaimiCounts = {};
walk(kaimi, n => { if (n.type) kaimiCounts[n.type] = (kaimiCounts[n.type] || 0) + 1; });
assert.strictEqual(kaimiCounts.heading, 15);
assert.strictEqual(kaimiCounts.table, 12);
let kaimiRows = 0;
walk(kaimi, n => { if (n.type === 'table') kaimiRows += (n.header ? 1 : 0) + n.rows.length; });
assert.strictEqual(kaimiRows, 164);

assert.strictEqual(dex.meta.id, 'Dex');
const dexCounts = {};
walk(dex, n => { if (n.type) dexCounts[n.type] = (dexCounts[n.type] || 0) + 1; });
assert.strictEqual(dexCounts.heading, 5);
assert.strictEqual(dexCounts.table, 3);
assert.strictEqual(dexCounts.list, 9);
assert.strictEqual(dexCounts.quote, 5);
assert.strictEqual(dexCounts.columns, 1);
let dexItems = 0;
walk(dex, n => { if (n.type === 'list') dexItems += n.items.length; });
assert.strictEqual(dexItems, 48);

assert.strictEqual(xingan.meta.id, 'XinGanZhiFa');
const xinganCounts = {};
walk(xingan, n => { if (n.type) xinganCounts[n.type] = (xinganCounts[n.type] || 0) + 1; });
assert.strictEqual(xinganCounts.heading, 22);
assert.strictEqual(xinganCounts.table, 7);
assert.strictEqual(xinganCounts.quote, 3);
assert.strictEqual(xinganCounts.list, 7);
assert.strictEqual(xinganCounts.columns, 2);
let xinganItems = 0;
walk(xingan, n => { if (n.type === 'list') xinganItems += n.items.length; });
assert.strictEqual(xinganItems, 25);

assert.strictEqual(g106.meta.id, 'g106');
const g106Counts = {};
walk(g106, n => { if (n.type) g106Counts[n.type] = (g106Counts[n.type] || 0) + 1; });
assert.strictEqual(g106Counts.heading, 16);
assert.strictEqual(g106Counts.table, 9);
assert.strictEqual(g106Counts.quote, 2);
assert.strictEqual(g106Counts.ruby, 114);
let g106Rows = 0;
walk(g106, n => { if (n.type === 'table') g106Rows += (n.header ? 1 : 0) + n.rows.length; });
assert.strictEqual(g106Rows, 64);

assert.strictEqual(newrules.meta.id, 'NewBlogEditRules');
const newrulesCounts = {};
walk(newrules, n => { if (n.type) newrulesCounts[n.type] = (newrulesCounts[n.type] || 0) + 1; });
assert.strictEqual(newrulesCounts.heading, 11);
assert.strictEqual(newrulesCounts.table, 3);
assert.strictEqual(newrulesCounts.codeBlock, 3);
assert.strictEqual(newrulesCounts.list, 2);
assert.strictEqual(newrulesCounts.quote, 1);
assert.strictEqual(newrulesCounts.columns, 1);
assert.strictEqual(newrulesCounts.ruby, 1);
assert.strictEqual(newrulesCounts.span, 3);

const hHtml = renderDocument(h107);
const sHtml = renderDocument(sample);
const kHtml = renderDocument(k111);
const j110Html = renderDocument(j110);
const j109Html = renderDocument(j109);
const eHtml = renderDocument(epilogue);
const tHtml = renderDocument(tighnari);
const zHtml = renderDocument(zhishu);
const mHtml = renderDocument(myfirst);
const jHtml = renderDocument(jijia);
const gHtml = renderDocument(ggggs);
const moHtml = renderDocument(mouban);
const mjHtml = renderDocument(mjd);
const calHtml = renderDocument(calendar);
const ganyingHtml = renderDocument(ganying);
const ladingHtml = renderDocument(lading);
const buzhuHtml = renderDocument(buzhu);
const debugHtml = renderDocument(debug);
const baigeHtml = renderDocument(baige);
const participleHtml = renderDocument(participle);
const columbinaHtml = renderDocument(columbina);
const themeHtml = renderDocument(theme);
const rulesHtml = renderDocument(rules);
const kaimiHtml = renderDocument(kaimi);
const dexHtml = renderDocument(dex);
const xinganHtml = renderDocument(xingan);
const g106Html = renderDocument(g106);
const newrulesHtml = renderDocument(newrules);

assert(hHtml.includes('<p class="TI">'));
assert(hHtml.includes('<strong><em>Castorice</em></strong>'));
assert(!hHtml.includes('source='), 'internal quote attributes must not leak into HTML');
assert(hHtml.includes('<cite>——老舍《鼓书艺人》(1938)</cite>'));
assert(hHtml.includes('<div class="TW"><table>'));
assert(sHtml.includes('<div class="suitcase"><div><table class="ara inlineblock">'));
assert(!sHtml.includes('<div class="suitcase"><div><div class="TW">'), 'tables in columns must not get a TW wrapper');
assert(sHtml.includes('<td colspan="4">'));
assert(sHtml.includes('lang="ar" dir="rtl"'));
assert(!sHtml.includes('[فَعَلَ]'), 'v1 paragraph brackets must not be retained');
assert(sHtml.includes('<tbody><tr><td>过去式变位</td>'), 'header=false table must not emit thead');
assert(kHtml.includes('<p>“飞马当空，银河斜挂。”</p>'));
assert(kHtml.includes('<p class="TI">北半球秋季星空看点是<span class="emphasis">秋季四边形</span>，由<strong>毕宿二</strong>（仙女座α）</p>'));
assert(j110Html.includes('class="external"'));
assert(j110Html.includes('target="_blank" rel="noopener"'));
assert(j109Html.includes('./external/j109.html'));
assert(eHtml.includes('<p class="cross">'));
assert(eHtml.includes('<br>'));
assert(tHtml.includes('<h3>注释</h3>'));
assert(tHtml.includes('class="naskh"'));
assert(tHtml.includes('class="ara"'));
assert(tHtml.includes('lang="ar" dir="rtl"'));
assert(!tHtml.includes('v[%{ara}'));
assert(zHtml.includes('<div class="cross"><h1 class="centered-text">一</h1>'));
assert(zHtml.includes('<p class="weak">①河戍'));
assert.strictEqual((zHtml.match(/<br>/g) || []).length, 14);
assert(mHtml.includes('<img src="./data/icon/QS.png" alt="QS Icon" class="inlineblock">'));
assert(mHtml.includes('<code><em>February 18 2026</em></code>'));
assert(mHtml.includes('<button value="Change Theme" onclick="changeTheme();">Change Theme</button>'));
assert(jHtml.includes('<div class="cross"><p class="centered"><strong>记甲辰八月十四子时天象</strong></p>'));
assert.strictEqual((jHtml.match(/<li>/g) || []).length, 7);
assert.strictEqual((gHtml.match(/<p>/g) || []).length, 7);
assert(moHtml.includes('<blockquote><p>verba volant, scripta manent.</p></blockquote>'));
assert(moHtml.includes('v.III.[PPP]N.Nom.Pl.'));
assert(!moHtml.includes('<p>PPP</p>'));
assert.strictEqual((mjHtml.match(/<table class="zebtable">/g) || []).length, 3);
assert.strictEqual((mjHtml.match(/<thead>/g) || []).length, 3);
assert.strictEqual((mjHtml.match(/<tr>/g) || []).length, 32);
assert(calHtml.includes('在较窄的(&lt;700像素)'));
assert(calHtml.includes('<blockquote><p>《三国志·魏书·少帝纪第四》</p>'));
assert.strictEqual((calHtml.match(/<li>/g) || []).length, 15);
assert(ganyingHtml.includes('<h2 class="centered-text">感樱</h2>'));
assert(ganyingHtml.includes('<img src="./blogs/resources/e5b0ee.png" alt="濯村樱花节" width="300" title="濯村街景">'));
assert(ladingHtml.includes('<strong>Ii</strong> 在i+元音时'));
assert(ladingHtml.includes("<strong>'Cae</strong> sar 凯撒"));
assert.strictEqual((ladingHtml.match(/<blockquote>/g) || []).length, 2);
assert(buzhuHtml.includes('<li>⏩「ている」类似于英语动词的现在分词（doing），表示状态持续。它的敬语是「ておる」。<blockquote>'));
assert(buzhuHtml.includes('<q>🆔先生は私に本を買って<span class="alert">くれました</span>。'));
assert.strictEqual((buzhuHtml.match(/<li>/g) || []).length, 20);
assert(debugHtml.includes('<td colspan="2" rowspan="2">'));
assert(debugHtml.includes('<footer>— Socrates</footer>'));
assert(debugHtml.includes('<li><ul><li>number</li><li>U780</li><li>f</li></ul></li>'));
assert(debugHtml.includes('<p>456<q>I have a dream.</q>456</p>'));
assert(baigeHtml.includes('<blockquote class="zigzag3d"><p>Columbina:<br>'));
assert.strictEqual((baigeHtml.match(/<hr>/g) || []).length, 18);
assert.strictEqual((baigeHtml.match(/<ol>/g) || []).length, 2);
assert(participleHtml.includes('<h3>1. 使用现在分词：</h3>'));
assert(participleHtml.includes('<h1>二、绝对夺格（又称独立夺格）</h1>'));
assert.strictEqual((participleHtml.match(/<blockquote>/g) || []).length, 18);
assert(columbinaHtml.includes('<div class="cross centered-text">'));
assert(columbinaHtml.includes('<p><strong><em>Columbina Hyposelenia</em></strong></p>'));
assert.strictEqual((columbinaHtml.match(/<blockquote/g) || []).length, 10);
assert(themeHtml.includes('<blockquote><p>A luna, cara cantica</p>'));
assert(themeHtml.includes('<p>adj.形容词 adv.副词 v.动词 v.[Dep.]异相动词'));
assert.strictEqual((themeHtml.match(/<blockquote>/g) || []).length, 38);
assert(rulesHtml.includes('<h2>4.2 单字母标识符</h2>'));
assert(rulesHtml.includes('<code>&lt;p&gt;</code>'));
assert.strictEqual((rulesHtml.match(/<ul>/g) || []).length, 2);
assert.strictEqual((kaimiHtml.match(/<table class="zebtable">/g) || []).length, 12);
assert(kaimiHtml.includes('<tr class="nebucoffee">'));
assert.strictEqual((kaimiHtml.match(/<tr\b/g) || []).length, 164);
assert(dexHtml.includes('<div class="suitcase"><div><table class="ex">'));
assert(dexHtml.includes('<td><strong>Анна</strong><br>Anna<br>安娜</td>'));
assert(dexHtml.includes('<q>lingua 在拉丁语中还有“语言”的意思。</q>'));
assert(dexHtml.includes('<p class="float-right">——《诗经·小雅·正月》</p>'));
assert(dexHtml.includes('<p class="float-right">——日本国語大辞典</p>'));
assert(xinganHtml.includes('<div class="suitcase"><div><table>'));
assert(xinganHtml.includes('<p class="float-right"><em>秦湘</em>'));
assert.strictEqual((xinganHtml.match(/<table>/g) || []).length, 7);
assert(g106Html.includes('<ruby>这<rp>(</rp><rt>P</rt><rp>)</rp></ruby>'));
assert(g106Html.includes('<ruby>几天<rp>(</rp><rt>WTGD</rt><rp>)</rp></ruby>'));
assert.strictEqual((g106Html.match(/<ruby>/g) || []).length, 114);
assert.strictEqual((g106Html.match(/<table class="ex">/g) || []).length, 4);
assert.strictEqual((g106Html.match(/href="\.\/external\/g106[1-4]\.html"/g) || []).length, 4);
assert(g106Html.includes('class="external"'));
assert(newrulesHtml.includes('<h1>一、行内元素</h1>'));
assert(newrulesHtml.includes('<h1>二、块状元素</h1>'));
assert(newrulesHtml.includes('<h1>三、其他</h1>'));
assert(newrulesHtml.includes('<span lang="ar" dir="rtl" class="ara">ط</span>'));
assert(newrulesHtml.includes('<ruby>这<rp>(</rp><rt>P</rt><rp>)</rp></ruby>'));

const ruby = renderInline(parseInline('ruby[这|P]'));
assert.strictEqual(ruby, '<ruby>这<rp>(</rp><rt>P</rt><rp>)</rp></ruby>');

const arabic = renderInline(parseInline('[الطغنري]{.naskh}'));
assert(arabic.includes('lang="ar" dir="rtl"'));
assert(arabic.includes('class="naskh"'));

const nested = renderDocument(parseDocument('- parent\n  - child A\n  - child B\n- sibling\n'));
assert.strictEqual(nested, '<ul><li>parent<ul><li>child A</li><li>child B</li></ul></li><li>sibling</li></ul>');

const multiBlock = renderDocument(parseDocument('- first\n\n  second paragraph\n'));
assert.strictEqual(multiBlock, '<ul><li>first<p>second paragraph</p></li></ul>');

const quotedAttrs = renderDocument(parseDocument(':::quote\nquoted text\n{.float-right} source\n:::\n'));
assert.strictEqual(quotedAttrs, '<blockquote><p>quoted text</p>\n<p class="float-right">source</p></blockquote>');

console.log('v2 parser/render tests: OK');
console.log('  h107: 16 headings, 5 tables, 83 rows, 5 quotes, 10 images');
console.log('  sample: 7 headings, 10 tables, 4 columns, 7 lists');
console.log('  k111: 2 paragraphs, 1 emphasis, 1 strong');
console.log('  j109/j110: 3 paragraphs, 2 links, 1 strong');
console.log('  Epilogue: 1 cross paragraph, 1 br');
console.log('  Tighnari: 13 paragraphs, 8 ara, 3 naskh, 5 code');
console.log('  ZhiShuSheng: 1 container, 4 centered headings, 14 br, 2 weak');
console.log('  MyFirstPost: 7 paragraphs, 1 image, 6 links, raw button');
console.log('  JiJia: 1 cross container, 9 paragraphs, 7 list items');
console.log('  GGGGS: 7 paragraphs');
console.log('  MouBan: 1 quote, 7 headings, 11 paragraphs, literal [PPP]');
console.log('  MJD: 3 zebtable tables, 32 rows');
console.log('  Calendar: 5 headings, 11 paragraphs, 2 lists, 15 items');
console.log('  GanYing: 1 cross container, 2 centered headings, 10 paragraphs, 1 image');
console.log('  LaDing: 12 paragraphs (10 outer + 2 quote), 2 quotes, 8 strong, 1 em');
console.log('  BuZhuDongCi: 5 headings, 23 paragraphs, 5 lists/20 items, 5 quotes, 1 table');
console.log('  Debug: 1 table/4 rows, 1 nested list, 1 quote+footer, 1 inline q');
console.log('  BaiGe: 19 quotes, 18 hr, 2 lists/10 items, 19 em, 16 code');
console.log('  Participle: 15 headings, 85 paragraphs, 18 quotes, 2 lists/8 items');
console.log('  Columbina: 10 headings, 80 paragraphs, 10 quotes, 1 container');
console.log('  ThemeSong: 5 headings, 143 paragraphs, 38 quotes');
console.log('  EditRules: 8 headings, 54 paragraphs, 175 code, 2 lists/14 items');
console.log('  KaiMi: 15 headings, 12 tables, 164 rows');
console.log('  Dex: 5 headings, 3 tables, 9 lists/48 items, 5 quotes, suitcase');
console.log('  XinGan: 22 headings, 7 tables, 7 lists/25 items, 3 quotes');
console.log('  g106: 16 headings, 9 tables/64 rows, 114 ruby');
console.log('  NewBlogEditRules: 11 headings, 3 tables, 3 code blocks, ruby/RTL');
console.log('  nested list: OK');
console.log('  rendered chars:', hHtml.length, '+', sHtml.length, '+', kHtml.length);
