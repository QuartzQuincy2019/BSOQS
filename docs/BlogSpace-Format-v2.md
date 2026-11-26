# BlogSpace 转写格式 v2：建议规范与现状对照

> 状态：建议稿，尚未实现。当前线上仍运行 v1 自定义标记（`parseMixed()`）。
>
> 版本：0.1（2026-11-26）
>
> 目的：在保留现有复杂排版能力（合并表格、图片尺寸、语义 class、多语言行内标注等）的前提下，借用 Markdown 的书写手感，降低转写成本，并给后续的校验、构建和迁移提供依据。

## 目录

1. 设计目标
2. 当前实现基线
3. v2 总览
4. 完整对照表
5. AST 与编译管线
6. 迁移策略
7. 实际文章改写示例
8. 覆盖检查表
9. 待决策问题
10. 总结

阅读建议：想看差异直接看第 4 节；想看具体文章怎么改看第 7 节；想评审规范本身看第 3、5、9 节。

> 注：本文档自身的 Markdown 表格中，代码里的 `|` 写作 `\|`，这是为了适配 Markdown 表格渲染，不是 v2 语法要求。

---

## 1. 设计目标

1. **普通内容写得快**：段落、标题、列表、强调、引用不再需要 `[ ]`、`s[]s` 这类容器。
2. **复杂结构仍然完整**：合并单元格、图注、引用出处、任意行内 class、多语言字体标注不能降级。
3. **语法无歧义**：块级与行内分开；`|`、`^`、`$` 不再同时承担多种含义。
4. **默认安全**：普通文本默认转义 HTML；只有显式 `raw` 才允许原生 HTML。
5. **可校验**：解析成 AST，错误带行号；构建阶段检查标签、表格、资源、id、日期。
6. **不改变视觉风格**：生成相同的 HTML 结构和 class，CSS 体系保持不变。
7. **可渐进迁移**：现有 27 篇继续用 v1 解析器，新文章使用 v2；不强制一次重写。

非目标：

- 不追求 CommonMark 兼容。
- 不复制 Markdown 的强调/表格边缘规则。
- 不为了“像 Markdown”而牺牲复杂格式能力。

---

## 2. 当前实现基线

### 2.1 文件与职责

| 文件 | 当前职责 |
|---|---|
| [BlogSpace.html](../BlogSpace.html#L211-L222) | 页面骨架、`#BlogSpace` / `#pageButtonArea` / `#PageInfo`、脚本加载顺序 |
| [js/database.js](../js/database.js#L2-L38) | `USERS`、`ROLES`、`POSTS_IN_ONE_PAGE` |
| [blogs/blogs.js](../blogs/blogs.js#L11-L45) | 文章数据；正文是 `contents` 字符串数组 |
| [js/bop.js](../js/bop.js#L7-L34) | 文章查询、启动排序、最新文章、折叠状态 |
| [js/generate.js](../js/generate.js#L167-L195) | 卡片、概览、作者、主题、正文 DOM |
| [js/logic.js](../js/logic.js#L242-L718) | `parseMixed()`：v1 标记 → HTML 字符串 |
| [js/po.js](../js/po.js#L6-L133) | 分页、按钮、PageInfo |
| [css/general.css](../css/general.css) / [css/blocks.css](../css/blocks.css) | 表格、卡片、标题、代码等样式 |

### 2.2 当前渲染链路

```text
blogs.js（27 篇，contents 字符串数组）
  → po.renderPage(1)
  → generateFoldedPost()
  → 点击标题
  → generatePostBody()
      → contents.join(" ")
      → parseMixed()
      → bodyArea.insertAdjacentHTML(...)
  → 浏览器解析生成 HTML
```

### 2.3 当前 v1 标记清单

| 类别 | 标记 |
|---|---|
| 块级 | `[段落]`、`h1[...]h1` … `h6`、`bq[...]bq`、`D[...]D`、`ul[\|...]ul`、`ol[\|...]ol`、`t[...]t` |
| 行内 | `s[...]s`、`i[...]i`、`c[...]c`、`v[...]v`、`q[...]q`、`A[...]A`、`I[...]I`、`in[...]in`、`br[]`、`hr[]` |
| 表格 | `^^` 表头行、`^` 普通行、`\|\|` 换行、`$` 结束行、`\|` 单元格、`\|?` 空单元格、`\|$`、`{cNrN}` 合并 |
| 属性 | `%{}` / `ƈ{}`、`ƭ{}`、`ŧ{}`、`ƹ{}`、`ƨ{}`、`ƥ{}`、`ẇ{}`、`ḣ{}`、`ḭ{}`、`ḓ{}`、`ṷ{}`、`ȧ{}`、`ǻ{}` |
| 固有属性 | `A[...]` → href、`I[...]` → src、`v[...]` → class、`in[...]` → type、`td/th` 的 `{...}` → 合并属性 |
| 转义 | 反斜杠转义下一个字符 |
| 原生 HTML | 直接透传，如 `<button>`、`<footer>` |
| 未闭合标签 | 保留原样，交给浏览器修复 |

### 2.4 当前内容的规模（粗略统计）

- 27 篇文章，正文约 7.6 万字符；
- 51 个表格，53 处 `rowspan` / `colspan`；
- 157 个 `bq[` 引用块；
- 541 处 `c[...]` 行内代码，部分内部还有 `s[...]` 嵌套；
- 300 处 `%{}` 属性，70 处 Unicode 属性符号；
- 62 处 `\[`、57 处 `\]`、11 处 `\|`、8 处 `\^` 转义。

这些数字说明：复杂表格、行内语义、引用出处和多语言标注是主要需求，不能简单降级为“普通 Markdown”。

---

## 3. v2 总览

### 3.0 与 Markdown 的边界

**借用 Markdown 的部分**：

- `#` 标题、空行分段、`-` / `1.` 列表、`>` 引用；
- `**粗体**`、`*斜体*`、`` `行内代码` ``；
- `[文本](url)`、`![alt](src)`；
- 代码围栏与行内属性的书写习惯。

**不采用 Markdown 的部分**：

- 不实现 CommonMark 的强调、列表、表格边缘规则；
- 表格必须放进 `:::table` 围栏，支持 `rowspan` / `colspan`；
- 图注、引用出处、提示块、多表并排是原生组件；
- 行内任意 class / 属性用 `{.class key=value}`；
- 原生 HTML 必须通过 `raw[...]` 或 `:::html`；
- 解析结果先成 AST，再做严格校验。

### 3.1 文件布局

建议每篇文章独立成文件：

```text
blogs/
  index.json              # 构建生成的文章索引
  posts/
    example.md
    h107.md
    Dex.md
    ...
  resources/              # 图片等资源，路径保持 ./blogs/resources/
```

`blogs/posts/*.md` 使用“Markdown 风格 + 显式组件块”，但**不是 CommonMark**。扩展名用 `.md` 是为了编辑器高亮和预览；解析器只实现本文档定义的子集。

如果坚持纯 HTML，也可以使用：

```text
blogs/posts/example.html
```

HTML 文件顶部用一段 JSON 元数据或构建脚本旁挂 `.json`。两种方案共用同一份 AST 和渲染器。

### 3.2 Frontmatter

```yaml
---
id: example
date: 2026-08-24
edited:
  - 2026-08-25
title: 北半球秋季星空看点
authors:
  - user: BLOG_OWNER
    role: FirstAuthor
topics:
  - 秋季四边形
  - 飞马座
format: 2
---
```

规则：

- `id` 必填且唯一；不再用 `date + title` 作为兜底。
- `date` 使用 `YYYY-MM-DD`；构建时校验日期顺序。
- `edited` 可选，数组；没有编辑时省略或空数组。
- `authors[].user` 对应 `USERS` 的键；`role` 对应 `ROLES`。
- `format: 2` 表示使用 v2 解析器；缺省为 1。
- `summary`、`cover`、`series` 等字段可后续扩展。

### 3.3 块级语法

#### 段落

空行分隔；普通换行合并为空格。

```text
第一段文字。

第二段文字，可以包含 **粗体**、*斜体*、`代码`。
```

块级属性写在段落第一行开头：

```text
{.TI} 古人的浪漫之处在于……
```

`{.TI}` 等价于当前的 `<p class="TI">`。

#### 标题

```text
# 一级标题
## 二级标题
###### 六级标题
```

带属性：

```text
## {#castor .section} 二、恒星和相关信息
```

#### 引用

简单引用：

```text
> 大江两岸，座座青山……
```

带出处：

```text
:::quote {author="老舍" source="《鼓书艺人》" cite="#ref-1"}
大江两岸，座座青山……
:::
```

输出：

```html
<blockquote>
  <p>大江两岸，座座青山……</p>
  <cite>——老舍《鼓书艺人》</cite>
</blockquote>
```

#### 列表

```text
- 第一项
- 第二项
  - 嵌套项

1. 第一步
2. 第二步
```

带属性（低频）：

```text
:::list {.compact}
- 第一项
- 第二项
:::
```

列表项属性写在标记之后：

```text
- {.important} 第一项
```

对应 v1 在 `|` 后写属性的形式（如 `|%{important}第一项`）。

#### 分割线

```text
---
```

#### 代码块

````text
```js
const a = 1;
```
````

输出 `<pre><code class="language-js">...</code></pre>`。代码块内容完全字面，不解析标记。

#### 原生 HTML

```text
:::html
<button value="Change Theme" onclick="changeTheme();">Change Theme</button>
:::
```

行内原生 HTML：

```text
raw[<footer>— Socrates</footer>]
```

`raw[...]` 用于必须保留在段落内部的 HTML；内容需要转义 `]`。

### 3.4 行内语法

| v2 写法 | 输出 | 说明 |
|---|---|---|
| `**文本**` | `<strong>` | 对应 v1 `s[...]s` |
| `*文本*` | `<em>` | 对应 v1 `i[...]i` |
| `` `文本` `` | `<code>` | 简单行内代码 |
| `[文本](url)` | `<a href="url">` | 对应 v1 `A[...]A` |
| `![alt](src)` | `<img alt src>` | 对应 v1 `I[...]I` |
| `[文本]{.class}` | `<span class="class">` | 对应 v1 `v[{class}...]v` |
| `[文本]{.quote cite="..."}` | `<q cite="...">` | 对应 v1 `q[...]q` |
| `ruby[基准\|注音]` | `<ruby>基准<rp>(</rp><rt>注音</rt><rp>)</rp></ruby>` | `rp` 由渲染器自动生成 |
| `**文本**{.emphasis}` | `<strong class="emphasis">` | 行内属性 |
| `\`（行尾） | `<br>` | 对应 v1 `br[]` |
| `<br>` | `<br>` | 行内原生换行，允许 |
| `` `a`{.lang} `` | `<code class="lang">` | 代码 class |

> `[文本]` 单独出现时是**普通文本**，不是标记。  
> 只有紧跟 `{` 的 `[文本]{...}` 和紧跟 `(` 的 `[文本](url)` 才会被解析为行内元素。  
> 因此要显示字面 `[1]` 可以直接写；如果不想显示方括号，就不要写 `[ ]`。只有确实要写“看起来像标记”的字面文本时，才用 `\[`。

行内属性统一写在**闭符号之后**：

```text
**秋季四边形**{.emphasis}
[Castor]{.latin .bold title="卡斯托尔"}
[链接](https://example.com){target=_blank .external}
![Data of Castor](./blogs/resources/h107_01.jpg){width=300 title="Data of Castor"}
```

#### Ruby 注音

v1 的 `ru` / `rp` / `rt` 三件套在 v2 中合并为一个行内组件：

```text
ruby[这|P] ruby[几天|WTGD] ruby[心里|NYJF]
```

输出：

```html
<ruby>这<rp>(</rp><rt>P</rt><rp>)</rp></ruby>
<ruby>几天<rp>(</rp><rt>WTGD</rt><rp>)</rp></ruby>
<ruby>心里<rp>(</rp><rt>NYJF</rt><rp>)</rp></ruby>
```

规则：

- 第一个未转义的 `|` 分隔“基准文本 / 注音”；
- `rp` 的括号由渲染器自动生成，作者不再手写 `rp[(]` / `rp[)]`；
- 注音按纯文本处理，需要字面 `|` 时写 `\|`；
- 在表格单元格内，Ruby 分隔符也要写成 `\|`（`|` 同时是表格分隔符）；
- 属性写在 `]` 之后，例如 `ruby[这|P]{.wubi}`；
- 需要多个 `<rt>`、复杂嵌套时，退回 `raw[...]` + 原生 `<ruby>`。

#### 阿拉伯语与 RTL

TighnariPronunciation 里的 v1 写法：

```text
v[%{ara}ط]v
v[%{naskh}الطغنري]v
v[%{ara}الْطِغْنَرِيْ]v
```

v2 写法：

```text
[ط]{.ara}
[الطغنري]{.naskh}
[الْطِغْنَرِيْ]{.ara}
```

输出约定：

```html
<span class="ara" lang="ar" dir="rtl">ط</span>
<span class="naskh" lang="ar" dir="rtl">الطغنري</span>
```

规则：

- `.ara`、`.arabic`、`.naskh` 作为行内 span 使用时，渲染器自动补 `lang="ar"` 和 `dir="rtl"`，作者无需重复写。
- 自动补 `lang` / `dir` **只作用于行内 `[text]{.ara}` / `[text]{.naskh}`**；表格或容器上的 `.ara` 只保留字体 class，不改变整张表的方向。
- 如显式写了 `lang` / `dir`，以显式值为准。
- 输出 CSS 建议加 `[lang="ar"], [dir="rtl"] { unicode-bidi: isolate; }`，避免阿拉伯语片段影响后面的中文标点。
- `c[...]` / 行内代码里的拉丁转写（如 `Al-Haytham`）保持 LTR，不要继承 `dir=rtl`。
- 表格中的阿拉伯语单元格推荐写 `| {lang=ar dir=rtl} الطغنري |`，或包成 `| [الطغنري]{.ara} |`；不要给整张混合表设置 `dir=rtl`。

#### 行内代码与嵌套格式

v1 允许 `c[s[...]s]c`，即代码内部还能嵌套强调。v2 的处理：

- 普通代码用反引号，内容字面；
- 需要“代码 + 强调”的少量场景，用 `code[...]` 组件：

```text
code[Castor]{.latin}
```

或在 `raw[...]` 中写 `<code><strong>Castor</strong></code>`。

不建议把反引号代码实现成可嵌套标记——那会重新引入解析歧义。

### 3.5 属性语法

统一使用 CSS 风格：

```text
{#id .class1 .class2 key="value" disabled}
```

规则：

- `#id` 写 `id` 属性；
- `.class` 写 class，可多个；
- `key=value` 写任意允许的属性；
- 布尔属性只写名字（如 `disabled`）；
- 值含空格、`}`、引号时必须加引号，并支持 `\"` 转义；
- 常用可写属性：`class`、`id`、`title`、`href`、`src`、`alt`、`width`、`height`、`colspan`、`rowspan`、`lang`、`dir`、`target`；
- 重复属性报错，不再“先到先得”；
- 禁止 `onclick` 等事件属性；需要交互时用组件或 `raw`。

#### 唯一的位置规则

> **块级属性前置，行内属性后置。**  
> 块级元素：属性写在内容之前。  
> 行内元素：属性紧跟在完整元素之后。

| 元素类型 | 属性位置 | 正确写法 | 错误写法 |
|---|---|---|---|
| 段落 | 行首、正文之前 | `{.TI} 正文` | `正文{.TI}`；`{.TI}` 单独一行 |
| 标题 | `##` 之后、标题文本之前 | `## {#id .class} 标题` | `## 标题 {#id .class}` |
| 列表项 | `-` / `1.` 之后、项内容之前 | `- {.important} 项` | `- 项 {.important}` |
| 表格单元格 | 单元格开头、内容之前 | `\| {rowspan=2} 内容 \|` | `\| 内容 {rowspan=2} \|` |
| 表格行 | 行前单独一行 | `\|> {.class}` | 行尾追加 `{...}` |
| 围栏组件 | 开头信息串 | `:::table {.ex}` | 写在闭合 `:::` 上 |
| 粗体 / 斜体 | 闭合标记之后 | `**文本**{.alert}` | `**文本** {.alert}` |
| 行内 span | `]` 之后 | `[文本]{.emphasis}` | `[文本] {.emphasis}` |
| 链接 | `)` 之后 | `[文本](url){target=_blank}` | `[文本](url) {target=_blank}` |
| 图片 | `)` 之后 | `![alt](src){width=300}` | `![alt](src) {width=300}` |
| 行内代码 | 反引号之后 | `` `code`{.lang} `` | `` `code` {.lang} `` |
| code 组件 | `]` 之后 | `code[**x**]{.lang}` | `code[**x**] {.lang}` |
| 行内引用 | `]` 之后 | `[文本]{.quote cite="..."}` | `[文本] {.quote}` |
| Ruby 注音 | `]` 之后 | `ruby[这\|P]{.wubi}` | `ruby[这\|P] {.wubi}` |

补充规则：

1. **元素与 `{` 之间不能有空格**。空格会让属性变成普通文本。
2. **一个元素只写一个属性组**，所有属性放在同一对 `{}` 内；不支持连续写多个 `{...}{...}`。
3. 块级属性只作用于当前块，不会延续到下一段。
4. 简单 `>` 引用不接收属性；需要 class 或出处时用 `:::quote {.class source="..."}`。
5. 围栏组件的属性只写在开头信息串，闭合 `:::` 永不接收属性。
6. 代码围栏的属性写在开头反引号之后：```` ```{.js} ````。
7. `raw[...]` 本身不再接属性；需要的属性写在 raw 内部的 HTML 上。
8. 表头行、普通行、表头单元格和普通单元格的位置规则相同。

#### 表格单元格属性

```text
| {.alert colspan=2} 合并标题 | 普通单元格 |
| {rowspan=2} 竖跨两行 | 值 |
```

对应 v1 的 `{c2}`、`{r2}`、`{c2r2}`。

#### 常见误写

| 误写 | 问题 | 正确写法 |
|---|---|---|
| `**文本** {.alert}` | 空格使属性失效 | `**文本**{.alert}` |
| `## 标题 {.class}` | 标题属性写到了内容后 | `## {.class} 标题` |
| `\| 内容 {rowspan=2} \|` | 单元格属性写到了内容后 | `\| {rowspan=2} 内容 \|` |
| `- 项 {.class}` | 列表项属性写到了内容后 | `- {.class} 项` |
| `:::table` … `:::{.ex}` | 闭合围栏不能带属性 | `:::table {.ex}` |
| `{.TI}` 单独一行再写正文 | 属性必须与块开头同一行/同一信息串 | `{.TI} 正文` |
| `[链接](url) {.class}` | 空格断开属性 | `[链接](url){.class}` |

### 3.6 表格

表格必须放在 `:::table` 围栏中，避免 `|` 与正文冲突。

```text
:::table {.ex caption="北河二数据"}
| 中文名 | 英文名 | 视星等 |
| :--- | :--- | ---: |
| 北河二 | Castor | 1.58 |
| 北河三 | Pollux | 1.14 |
:::
```

规则：

- 第一段表头行 + 分隔行组成 `<thead>`；
- 分隔行用 `---`，冒号控制对齐；
- 没有表头时使用 `header=false`，第一行直接作为数据行；
- 每行以 `|` 开始和结束（推荐；允许省略最外层 `|`，但必须至少有一个 `|`）；
- 单元格内容只能是行内语法，不能放块级组件；
- 字面 `|` 写 `\|`；
- 合并：

```text
| {rowspan=2} 北河二 | Castor |
| 双子座α |
```

- 表注用 `caption` 属性；表 class 直接写在围栏信息串；
- 行属性（低频）在行前写 `|> {.class}`，作用于下一行；表头行前同样适用；
- 表格默认输出 `<div class="TW"><table>...</table></div>`，保持现有响应式样式；可用 `wrapper=false` 关闭；
- 需要极其复杂的表（多行单元格、嵌套表格）时，退回 `:::html` + 原生 `<table>`。

多表并排：

```text
:::columns {.suitcase}
:::table
| 奇天干 | 偶天干 |
| --- | --- |
| 甲 | 乙 |
:::
:::table
| 奇地支 | 偶地支 |
| --- | --- |
| 子 | 丑 |
:::
:::
```

对应 v1 的 `D[%{suitcase}D[t[...]t t[...]t]D]D`。

### 3.7 图片与图注

行内图片：

```text
![Data of Castor](./blogs/resources/h107_01.jpg){width=300 title="Data of Castor"}
```

带图注的 figure：

```text
:::figure {src="./blogs/resources/h107_01.jpg" width=300 alt="Data of Castor"}
图一：北河二的数据
:::
```

输出：

```html
<figure>
  <img src="..." width="300" alt="Data of Castor">
  <figcaption>图一：北河二的数据</figcaption>
</figure>
```

### 3.8 提示块与通用容器

提示块（v1 没有直接对应，通常用 `D[%{...}]` 模拟）：

```text
:::note {type=warning title="注意"}
这里的内容会被包裹成 `<aside class="note note-warning">`。
:::
```

保留通用容器，作为迁移旧 `D[...]` 的入口：

```text
:::container {.cross}
任意块级内容。
:::
```

### 3.9 转义与 HTML 策略

规则：

- 普通文本默认转义 `<`；单独的 `&` 也转义；
- 允许合法的 HTML 字符实体（如 `&lt;`、`&amp;`）原样通过，方便兼容旧文；
- 显示 `<` 可以写 `\<`，或写安全的字符实体 `&lt;`；
- `\` 转义下一个 ASCII 标点；`\\` 表示字面反斜杠；
- `[` / `]` 只有在会被识别为 `[文本]{...}` 或 `[文本](url)` 时才需要转义；普通 `[文本]` 直接写；
- 行内代码、代码块内容完全字面；
- `raw[...]` / `:::html` 是唯一的原生 HTML 入口；
- 例外：`<br>` 是允许直接使用的行内空元素；
- 链接协议允许 `http`、`https`、`mailto`、相对路径；禁止 `javascript:`；
- `target="_blank"` 自动补 `rel="noopener"`；
- 构建阶段可选 allowlist 校验 raw HTML。

### 3.10 空白、缩进与嵌套

- 空行分隔块；
- 列表嵌套用 2 个空格；
- 块引用/组件可以嵌套，围栏用 `:::` 起止，允许同名嵌套；
- 表格单元格内只允许行内语法；
- 行内元素可以互相嵌套；
- 块级元素不能出现在行内元素中，解析时报错，不再交给浏览器修复。

---

## 4. 完整对照表

### 4.1 块级结构

| 当前 v1 | 当前输出 / 行为 | v2 建议 | 迁移说明 |
|---|---|---|---|
| `[文本]` | `<p>` | 空行分隔的普通段落 | 最常见的替换；不再需要外层 `[ ]` |
| `[%{TI}文本]` | `<p class="TI">` | `{.TI} 文本` | 属性前缀 |
| `h1[文本]h1` … `h6` | `<h1>` … `<h6>` | `#` … `######` | 标题属性写在 `##` 之后、文本之前 |
| `bq[文本]bq` | `<blockquote>` | `> 文本` | 简单引用 |
| `bq[%{cross}...]bq` | `<blockquote class="cross">` | `:::quote {.cross}` | 带属性/出处的引用用组件 |
| `D[文本]D` | `<div>` | `:::container {.class}` | 通用容器 |
| `D[%{cross}...]D` | `<div class="cross">` | `:::container {.cross}` | 语义化后可改为专用组件 |
| `D[%{TW}...]D` | 表格外层 `<div class="TW">` | `:::table` 默认自动包 `.TW` | 不再手写容器 |
| `D[%{suitcase}...]D` | `<div class="suitcase">` 内多个表格 | `:::columns {.suitcase}` | 多表并排 |
| `ul[\|a\|b]ul` | `<ul><li>a</li><li>b</li></ul>` | `- a` / `- b` | 行首列表 |
| `ul[%{class}\|a\|b]ul` | `<ul class="class"><li>…</li></ul>` | `:::list {.class}` | 列表容器属性 |
| `ol[\|a\|b]ol` | `<ol><li>…</li></ol>` | `1. a` / `2. b` | 行首列表 |
| `\|%{class}item` | `<li class="class">item</li>` | `- {.class} item` | 列表项属性 |
| `t[...]t` | `<table>` | `:::table` 围栏 | 见 4.4 |
| `br[]` | `<br />` | 行尾 `\` 或 `<br>` | 行内换行 |
| `hr[]` | `<hr />` | `---` | 独立一行 |
| 原生 HTML（段落级） | 直接透传 | `:::html` | 必须显式声明 |
| 原生 HTML（行内） | 直接透传 | `raw[...]` | 必须显式声明 |

### 4.2 行内结构

| 当前 v1 | 当前输出 / 行为 | v2 建议 | 迁移说明 |
|---|---|---|---|
| `s[文本]s` | `<strong>` | `**文本**` | 支持行内属性 |
| `s[%{emphasis}文本]s` | `<strong class="emphasis">` | `**文本**{.emphasis}` | 属性后置 |
| `i[文本]i` | `<i>` | `*文本*` | — |
| `c[文本]c` | `<code>` | `` `文本` `` | 简单代码 |
| `c[s[文本]s]c` | `<code><strong>…</strong></code>` | `code[文本]{...}` 或 `raw[...]` | 复杂嵌套代码 |
| `v[{class}文本]v` | `<span class="...">` | `[文本]{.class}` | 行内 span |
| `v[{sa}दक्षिण]v` | `<span class="sa">` | `[दक्षिण]{.sa lang=sa}` | 建议加 `lang` |
| `v[%{ara}ط]v` | `<span class="ara">ط</span>` | `[ط]{.ara}` | 自动补 `lang=ar dir=rtl` |
| `v[%{naskh}الطغنري]v` | `<span class="naskh">الطغنري</span>` | `[الطغنري]{.naskh}` | 自动补 `lang=ar dir=rtl` |
| `q[文本]q` | `<quote>`（自定义元素） | `[文本]{.quote cite="..."}` → `<q>` | 改为标准 `<q>` |
| `ru[这rp[(]rprt[P]rtrp[)]rp]ru` | `<ruby>这<rp>(</rp><rt>P</rt><rp>)</rp></ruby>` | `ruby[这\|P]` | `rp` 自动生成 |
| `A[{url}文本]A` | `<a href="url">` | `[文本](url)` | — |
| `A[{url}%{external}ǻ{_blank}文本]A` | `<a href class target>` | `[文本](url){.external target=_blank}` | 属性后置 |
| `I[{src}ẇ{300}ȧ{alt}ƭ{title}]I` | `<img src width alt title>` | `![alt](src){width=300 title="..."}` | — |
| `in[{type}...]in` | `<input>` | `:::html` 或表单组件 | 当前未使用，可废弃 |
| 裸 `<footer>` / `<button>` | 直接透传 | `raw[...]` / `:::html` | 不再默认可写任意 HTML |

### 4.3 属性

| 当前 v1 | 当前含义 | v2 建议 | 备注 |
|---|---|---|---|
| `%{x}` / `ƈ{x}` | class | `.x` | 支持多个 `.a.b` |
| `ƭ{x}` | title | `title="x"` | — |
| `ŧ{x}` | type | `type="x"` | 主要用于 input |
| `ƹ{x}` | href | 链接目标 `(url)` | — |
| `ƨ{x}` | src | 图片 `(src)` | — |
| `ƥ{x}` | placeholder | `placeholder="x"` | 表单 |
| `ẇ{x}` | width | `width=x` | 图片/表格 |
| `ḣ{x}` | height | `height=x` | — |
| `ḭ{x}` | id | `#x` | 全局唯一校验 |
| `ḓ{x}` | min | `min=x` | 表单 |
| `ṷ{x}` | max | `max=x` | 表单 |
| `ȧ{x}` | alt | 图片 alt 文本 | 建议必填 |
| `ǻ{x}` | target | `target=x` | `_blank` 自动补 rel |
| `A[...]` 的 `{...}` | 固有 href | `[文本](url)` | 不再特殊 |
| `I[...]` 的 `{...}` | 固有 src | `![](src)` | 不再特殊 |
| `v[...]` 的 `{...}` | 固有 class | `[文本]{.class}` | 不再特殊 |
| `in[...]` 的 `{...}` | 固有 type | `type=...` | 低优先级 |
| `td/th` 的 `{...}` | 合并属性 | `{colspan=2 rowspan=2}` | 显式命名 |
| 属性值单引号包裹、不转义 | 可能破坏 HTML | 双引号 + 转义 | 构建阶段校验 |
| 重复属性先到先得 | 静默行为 | 报错 | 更严格 |

### 4.4 表格

| 当前 v1 | 当前输出 / 行为 | v2 建议 | 备注 |
|---|---|---|---|
| `t[%{ex}...]t` | `<table class="ex">` | `:::table {.ex}` | — |
| `%{TW}` 包裹 | `<div class="TW"><table>` | `:::table` 默认包 `.TW` | 保持现有 CSS |
| `%{cross-1-1}` | 表格十字边框 class | `:::table {.cross-1-1}` | 保留 class |
| `%{EvenColumnCode}` | 偶数列代码字体 | `:::table {.EvenColumnCode}` | 保留 class |
| `^^` | 表头行 `<th>` | 第一行 + `\| --- \|` 分隔行 | 自动 `<thead>` |
| `^` | 普通行 `<tr>` | 每个 `\| ... \|` 行 | 自动结束，无 `$` |
| `\|\|` | 结束当前行、开始新行 | 换行 | 不再需要 |
| `$` | 结束当前行 | 换行 | 不再需要 |
| `\|` | 单元格分隔 | `\|` 单元格分隔（表格块内） | 作用域受限于 `:::table` |
| `\|?` | 空单元格 | `\|  \|` 或 `\| { } \|` | 空内容即可 |
| `\|$` | 关闭单元格、留下 `$` 结束行 | 换行 | 不再需要 |
| `{c2}` | `colspan='2'` | `{colspan=2}` | 显式命名 |
| `{r2}` | `rowspan='2'` | `{rowspan=2}` | 显式命名 |
| `{c2r2}` | 两者合并 | `{colspan=2 rowspan=2}` | 显式命名 |
| `^%{class}` | 行属性 | `\|> {.class}` | 作用于下一行，低频 |
| 表格内 `\|` 与列表 `\|` 冲突 | 解析器需要结构栈区分 | 表格围栏内 `\|` 只属于表格 | 消除歧义 |

### 4.5 容器、class 与视觉契约

| 当前 class / 写法 | 当前用途 | v2 建议 | 视觉影响 |
|---|---|---|---|
| `TI` | 首行缩进 | `{.TI}` / `{.text-indent}` | 不变 |
| `TW` | 表格横向滚动/居中 | `:::table` 自动包 `.TW` | 不变 |
| `ex` | 表格外框 | `:::table {.ex}` | 不变 |
| `cross-1-1` | 表格十字边框 | `:::table {.cross-1-1}` | 不变 |
| `EvenColumnCode` | 偶数列代码字体 | `:::table {.EvenColumnCode}` | 不变 |
| `zebtable` | 斑马纹表格 | `:::table {.zebtable}` | 不变 |
| `suitcase` | 多表并排 | `:::columns {.suitcase}` | 不变 |
| `cross` | 通用 cross 容器/主题样式 | `:::container {.cross}` 或 `:::quote {.cross}` | 不变 |
| `ara` | 阿拉伯语字体 | 行内 `{.ara}` 自动补 `lang=ar dir=rtl`；表格上仅字体 class | 字号不变 |
| `ipa` | IPA 音标 | `{.ipa}` / `{.doulos}` / `{.doulossil}` | 使用 Doulos SIL |
| `rtl` | 整块/行内右到左 | `{.rtl}` 或 `dir=rtl` | 样式不变 |
| `inlineblock` | 行内块布局 | `{.inlineblock}` | 不变 |
| `centered` | 居中别名 | `{.centered}` | 与 `centered-text` 等价 |
| `line-through` | 删除线 | `{.line-through}` | 不变 |
| `float-right` | 右对齐出处 | `{.float-right}` 或 `:::quote` 自动出处 | 不变 |
| `centered-text` | 居中 | `{.centered-text}` | 不变 |
| `emphasis` | 强调色 span | `{.emphasis}` | 不变 |
| `alert` | 警示色 span | `{.alert}` | 不变 |
| `naskh` | 阿拉伯字体 | `{.naskh}`，渲染时自动补 `lang=ar dir=rtl` | 建议同时保留 class |
| `sa` / `sanskrit` | 天城体字体 | `lang=sa` + `{.sa}` | 建议同时保留 class |
| `arabic` | 阿拉伯语 | `lang=ar` + `{.arabic}` | 建议同时保留 class |
| `BA` | 拉丁语字体 | `{.BA}` / `{.latin}` | 建议保留 class 别名 |
| `quote` 元素 | 非标准行内引用 | 改为 `<q>` | 需要 CSS 从 `quote` 改为 `q` |

### 4.6 解析与数据行为

| 当前 v1 行为 | 问题 | v2 行为 |
|---|---|---|
| 未闭合标签保留，浏览器修复 | DOM 与源文件不一致，错误不可见 | 解析报错，构建失败 |
| 原生 HTML 直接透传 | `<cantum>` 被吞、XSS 风险 | 默认转义；`raw` 显式 |
| `contents` 用空格 `join` | 块之间产生不可控空白 | 块级 AST，段落之间自动换行 |
| `type: "blog"` | 当前未使用 | 省略；或保留作兼容字段 | 目前只有一种文章类型 |
| 内容写在 JS 字符串里 | 双重转义、巨大单文件 | 每篇独立文件 + frontmatter |
| `edited` 是 JS 数组 | 易漏、格式不统一 | frontmatter 数组，构建校验 |
| `id` 缺失时 `date + title` 兜底 | 可能重复/含空格 | `id` 必填且唯一 |
| 启动时排序 | 依赖运行时代码 | 构建时排序并校验 |
| 运行时 `parseMixed` | 首次展开才解析、旧浏览器需支持新语法 | 构建时预编译为 HTML |
| 表格自动插入 `<tbody>` | 依赖浏览器行为 | 渲染器显式输出 `<thead>/<tbody>` |
| class 直接写在正文 | 内容与样式耦合 | 保留 class 兼容，同时提供语义组件 |

### 4.7 全量扫描补充（2026-11-26）

对 27 篇文章的 `contents` 做了完整 token / 原生 HTML / class 扫描，结论：

- v1 DSL 实际出现的块级、行内 token 均在本文档覆盖范围内；此前漏掉的 `ru` / `rp` / `rt` 已补充为 `ruby[基准|注音]`。
- 没有发现新的 DSL 开标签；扫描中出现的 `Annabr[`、`GFs[`、`textv[` 等只是正文文字紧邻 `br[]` / `s[` / `v[`，不是独立标签。
- 原生 HTML 实际只出现在：
  - `MyFirstPost` 的 `<button onclick="changeTheme();">`；
  - `Debug` 的 `<footer>— Socrates</footer>`。
  这两类都走 `raw[...]` / `:::html`。
- 正文中还有两处**字面小于号，不是标签**：
  - `AboutBlogSpaceCalendar` 的 `<700像素`；
  - `XinGanZhiFa` 的代码片段 `if(M <= 2)`。
  v2 中前者按文本转义，后者放在代码跨度内按字面处理。
- 实体：`&lt;` / `&gt;`，以及 Nerd Font 私有区图标（`&#xf525;`、`&#xf0b08;` 等）；v2 允许安全实体透传。
- class 实际使用补充：`ara`、`inlineblock`、`centered`、`line-through`、`cross`；其余 `priv` / `new` / `blue` / `t1` / `red` 主要出现在 Edit Rules 的示例里，通用 `{.class}` 已能覆盖。
- `in[...]` 只在 Edit Rules 示例中出现，没有实际文章使用，继续标记为可废弃。
- `TighnariPronunciation` 有 8 个 `.ara`、3 个 `.naskh` 阿拉伯语行内 span；v1 当前输出只有 class，没有 `lang` / `dir`。v2 的行内 `[text]{.ara}` / `[text]{.naskh}` 会补 `lang=ar dir=rtl`。
- `external/*.html` 是 6 个独立手写 HTML 页面（主要使用 `span` / `table` / `td` / `code` 等），不经过 v1/v2 DSL 解析；迁移时按原 HTML 保留，或逐个改成组件。

> 本次只做扫描与规范补充，不修改现有 ruby 字号或行高。

---

## 5. AST 与编译管线

### 5.1 AST 节点

```text
Document
  meta: Frontmatter
  blocks: Block[]

Block =
  Paragraph(inlines, attrs)
  Heading(level, inlines, attrs)
  List(ordered, items: ListItem[], attrs)
  Blockquote(blocks, attrs)
  Table(caption, header, rows: Row[], attrs)
  Figure(src, alt, width, height, caption, attrs)
  Quote(blocks, author, source, cite, attrs)
  Note(blocks, type, title, attrs)
  Columns(blocks, attrs)
  Container(blocks, attrs)
  RawHtml(text)
  ThematicBreak
  CodeBlock(lang, text)

Inline =
  Text | Strong | Em | Del | Code(inlines, attrs) | Link | Image | Span | Q | Ruby(base, annotation, attrs) | Br | RawInline
```

属性统一为：

```js
{
  id: "castor",
  classes: ["emphasis", "latin"],
  attrs: { title: "...", width: "300" }
}
```

### 5.2 解析阶段

1. **Frontmatter**：解析元数据，校验必填字段。
2. **Block scanner**：按行识别标题、列表、引用、围栏组件、表格、代码块、段落。
3. **Inline parser**：在段落/标题/单元格内解析强调、代码、链接、图片、span、属性。
4. **Component parser**：处理 `table`、`figure`、`quote`、`note`、`columns`、`container`、`list`、`html`。
5. **Validation**：检查嵌套、表格列数、属性、资源、id、日期。
6. **Renderer**：AST → 稳定 HTML；保留现有 class。

### 5.3 构建输出

```text
blogs/posts/*.md
  → parser/AST
  → validate
  → render
  → blogs/index.json
  → blogs/rendered/<id>.html（可选）
```

前端只需要：

```js
const blog = blogsIndex.find(...);
body.innerHTML = blog.html; // 构建产物，可信
```

如果必须保留 `file://` 直接打开，可以把渲染结果内嵌到生成的 `blogs/rendered.js`，避免 `fetch` 限制。

### 5.4 错误示例

```text
h107.md:42:3  error  unclosed component ":::table"
h107.md:18:1  error  image not found: ./blogs/resources/h107_11.jpg
example.md:7:1   error  duplicate id "castor"
blogs/Dex.md  error  table row 4 has 5 cells, expected 4
```

---

## 6. 迁移策略

### 6.1 版本共存

```js
{ format: 1, contents: [...] }  // 现有文章，继续 parseMixed()
{ format: 2, body: "..." }      // 新文章，v2 parser
```

- `format` 缺省为 1；
- 未知版本构建失败；
- 旧文章不强制迁移。

### 6.2 分阶段

1. **快照**：把当前 27 篇渲染成 HTML，记录文本、表格、图片、id。
2. **实现 v2 parser**：先只支持段落、标题、列表、强调、链接、图片。
3. **新文章用 v2**：验证真实写作体验。
4. **组件化**：表格、figure、quote、columns、raw。
5. **批量迁移**：简单模式脚本转换，复杂表格手工迁移。
6. **切换默认**：新文章默认 v2；v1 只读。
7. **移除 v1**：确认旧文章全部迁移或永久冻结。

### 6.3 可自动转换的模式

| v1 | v2 |
|---|---|
| `s[x]s` | `**x**` |
| `i[x]i` | `*x*` |
| `c[x]c` | `` `x` `` |
| `A[{url}x]A` | `[x](url)` |
| `I[{src}ẇ{300}ȧ{alt}]I` | `![alt](src){width=300}` |
| `[x]` | 普通段落 |
| `h1[x]h1` | `# x` |
| `ul[\|a\|b]ul` | `- a` / `- b` |
| `ol[\|a\|b]ol` | `1. a` / `2. b` |
| `br[]` | 行尾 `\` |
| `hr[]` | `---` |

需要手工迁移：

- 合并单元格表格；
- `D[%{TW}]` / `D[%{suitcase}]` 容器；
- 带嵌套格式的 `c[...]`；
- 行内原生 HTML；
- 复杂引用出处；
- 任何未闭合标签的历史文章。

### 6.4 回归测试

- 每篇文章渲染后文本内容与旧版一致（允许已知修复带来的长度变化）；
- 表格行列数一致；
- 图片、链接路径可用；
- 标题锚点、id 不变；
- 页面分页和折叠状态不变；
- 视觉快照：桌面/移动端关键页面。

---

## 7. 实际文章改写示例

完整样本见 [blogs/posts/h107.v2.md](../blogs/posts/h107.v2.md)（h107，14 类 v1 标识符）、[blogs/posts/SampleParadigmsOfTrilateralVerbs.v2.md](../blogs/posts/SampleParadigmsOfTrilateralVerbs.v2.md)（列表/多表并排）和 [blogs/posts/README.md](../blogs/posts/README.md)（对照说明）。

### 7.1 h107：段落、图片、表格

v1：

```text
[%{TI}古人的浪漫之处在于……这颗恒星在东方的名字是 s[北河二]s。]
I[{./blogs/resources/h107_01.jpg}ẇ{300}ȧ{Data of Castor}ƭ{Data of Castor}]I
D[%{TW}t[%{ex}^^|中文名|英文名||北河二|Castor]t]D
```

v2：

```text
{.TI} 古人的浪漫之处在于……这颗恒星在东方的名字是 **北河二**。

:::figure {src="./blogs/resources/h107_01.jpg" width=300 alt="Data of Castor"}
图一：北河二的数据
:::

:::table {.ex}
| 中文名 | 英文名 |
| --- | --- |
| 北河二 | Castor |
:::
```

### 7.2 Dex：列表 + 合并表格

v1：

```text
ul[|case 容器…… -> cassette 磁带盒|
cigar 雪茄 -> cigarette 香烟]ul
D[%{TW}t[%{ex}^^|正式全名|简称|指小|$ ^|...|$]t]D
```

v2：

```text
- case 容器…… -> cassette 磁带盒
- cigar 雪茄 -> cigarette 香烟

:::table {.ex}
| 正式全名 | 简称 | 指小 |
| --- | --- | --- |
| **Анна** | Аня | Анечка |
| **Екатерина** | Катя | Катюша |
:::
```

### 7.3 挪德卡莱主题曲：引用 + 出处

v1：

```text
bq[[Aves, ferte cantam&lt;cantum&gt; cara&lt;carum&gt;][群鸟啊][带去（我）珍爱的歌谣]]bq[（...）]
```

v2：

```text
:::quote {.cross}
Aves, ferte cantam&lt;cantum&gt; cara&lt;carum&gt;

群鸟啊

带去（我）珍爱的歌谣
:::

（...）
```

如果出处需要独立显示：

```text
:::quote {author="..." source="..."}
Aves, ferte cantam&lt;cantum&gt; cara&lt;carum&gt;
:::
```

### 7.4 BlogSpace Edit Rules：代码与行内标记

v1：

```text
[c[ul\\[]c代表c[&lt;ul&gt;]c，闭合同上]
```

v2：

```text
`ul[` 代表 `<ul>`，闭合同上。
```

代码块：

````text
```text
ul[|item1|item2]ul
```
````

---

## 8. 覆盖检查表

- [x] 普通段落
- [x] 标题 h1–h6
- [x] 粗体 / 斜体 / 代码
- [x] 行内 span / class
- [x] 行内引用
- [x] Ruby 注音（`ruby[基准\|注音]`，`rp` 自动生成）
- [x] 阿拉伯语 / RTL（`{.ara}` / `{.naskh}`，自动补 `lang=ar dir=rtl`）
- [x] 块引用 / 出处
- [x] 链接
- [x] 图片 / 尺寸 / alt / title
- [x] 图注 figure
- [x] 分割线
- [x] 换行
- [x] 无序列表 / 有序列表 / 嵌套列表
- [x] 表格
- [x] 表头行
- [x] 空单元格
- [x] colspan / rowspan
- [x] 表格 class / caption
- [x] 多表并排
- [x] 通用 div 容器
- [x] 行内原生 HTML
- [x] 块级原生 HTML
- [x] 转义
- [x] 未闭合标签报错
- [x] 属性 / intrinsic 属性
- [x] 多语言 / RTL / 字体 class
- [x] 现有 CSS class 保持
- [x] 表格行属性（`|>` 行前属性；复杂情况仍可 raw HTML）
- [ ] input 表单组件（当前未使用；建议废弃）
- [ ] 自定义 `quote` 元素的 100% 视觉迁移（建议改为 `<q>`，需要补 CSS）

---

## 9. 待决策问题

1. **基础语法**：采用本文的“Markdown 风格但非 CommonMark”，还是直接做 CommonMark + 扩展？  
   建议前者：规则更小、歧义更少，复杂表格不需要插件。
2. **表格写法**：`:::table` + 管道行，还是 TSV/HTML 表？  
   建议管道行；复杂表允许 raw HTML。
3. **属性语法**：`{.class #id key=value}` 是否符合你的书写习惯？
4. **行内代码嵌套**：保留 `code[...]`，还是只允许反引号 + raw HTML？  
   建议保留 `code[...]`，因为现有内容确实有嵌套强调。
5. **文件格式**：每篇 `.md`，还是坚持 `.html`？  
   两者都可接同一 AST；`.md` 编辑体验更好，`.html` 更贴近“纯 HTML”。
6. **是否保留 `quote` 元素**：建议改为 `<q>`，但需要同步 CSS。
7. **是否立即迁移 27 篇**：建议先新文章试用，再批量迁移。
8. **raw HTML 的信任边界**：仅站主可写，还是未来多作者？后者需要 allowlist。

---

## 10. 一句话总结

> v2 的定位不是“Markdown 替代品”，而是：**普通内容借用 Markdown 的书写手感，复杂内容保留自定义语法的表达力，整体由 AST、严格校验和构建流程保证可维护性。**

如果只能先做一件事：**把段落/标题/列表/强调换成行首语法，把表格和 HTML 收进显式围栏，再给解析器加行号错误。** 这一步就能消掉大部分转义和调试时间。
