---
id: NewBlogEditRules
date: 2026-11-26
title: New Blog Edit Rules
topics:
  - BlogSpace
  - DSL
  - 文档
authors:
  - user: BLOG_OWNER
    role: FirstAuthor
format: 2
---

# 一、总则

v2 的正文由构建脚本预编译，浏览器不再解析 `[...]`。因此，裸 `[`、`]` 是普通字符；只有 `[文本]{...}` 与 `[文本](url)` 才是标记。

正文按空行分块。块级属性写在块首，行内属性写在标记之后。两者不要混用。

# 二、段落、标题与属性

普通段落直接书写。需要首行缩进时，在段首写 `{.TI}`：

{.TI} 这是首行缩进段落。

标题用 `#` 到 `######`，级别与 HTML 的 `h1`–`h6` 对应：

## 二级标题

块级属性写在标题文字之前，例如 `## {.centered-text} 标题`。一个块只写一组属性，属性组与内容之间保留一个空格。

# 三、行内标记

- 粗体用 `**文本**`；
- 斜体用 `*文本*`；
- 行内代码用一对反引号包围；
- 链接写 `[文本](https://example.com)`；
- 图片写 `![替代文本](./blogs/resources/a.png)`；
- 行内 span 写 `[文本]{.emphasis}`，属性在 `]` 之后；
- 代码组件写 `code[代码中的**强调**]`，内部仍可解析行内标记；
- 原文 HTML 写 `raw[<span>原文</span>]`。

普通文本中的 `*`、`[`、`]`、反引号如需字面显示，用反斜杠转义。HTML 默认转义，只有 `raw[...]` 与 `:::html` 例外。

# 四、表格

表格必须放在 `:::table` 组件中：

:::table {.ex}
| 列 A | 列 B |
| --- | --- |
| 1 | 2 |
:::

表头由第二行的 `---` 分隔行确定；没有表头时写 `:::table {header=false}`。单元格属性前置，例如 `| {colspan=2} 合并 |`；行属性单独一行，例如 `|> {.new}`。单元格内的 `|` 写成 `\|`。

# 五、列表、引用与容器

列表用 `-` 或 `1.`，缩进两个空格表示嵌套。列表项中的多段内容也缩进两个空格：

- 第一项
  - 子项
- 第二项

引用与多栏使用围栏组件：

:::quote
引用内容
:::

:::columns {.suitcase}
:::table {.ex}
| A | B |
| --- | --- |
| 1 | 2 |
:::
:::

`:::container {.cross}` 用于通用容器；`:::html` 用于整段原文 HTML。组件以单独的 `:::` 结束，结束行不写属性。

# 六、阿拉伯语与 ruby

阿拉伯语行内文本用 `.ara` 或 `.naskh`，渲染器自动补 `lang="ar"` 与 `dir="rtl"`：

[ط]{.ara}

[الطغنري]{.naskh}

表格中的阿拉伯语单元格仍建议显式写 `{lang=ar dir=rtl}`；不要给整张混合表设置 `dir=rtl`。

Ruby 写作 `ruby[基准|注音]`：

ruby[这|P]

Ruby 的分隔符在表格单元格中写成 `\|`。`rp` 括号由渲染器自动生成，不要手写。

# 七、文件与检查

每篇文章一个 `.v2.md` 文件，frontmatter 至少包含 `id`、`date`、`title`，并写 `format: 2`。`id` 必须唯一。新增 v2 文件后运行：

`node tools/v2/build.js`

构建会覆盖同 id 的旧文章，或把新 id 追加为新文章。提交前运行 `node tools/v2/build.js --check` 与 `node tools/v2/test.js`，不要手改 `blogs/v2/compiled.js`。
