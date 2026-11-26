# BlogSpace v2 toolchain

第一阶段是独立的 v2 编译/预览工具，不接入线上 `BlogSpace.html`。

## 文件

- `parser.js`：frontmatter、块级组件、列表、表格、行内语法 → AST
- `render.js`：AST → HTML
- `build.js`：编译 `docs/samples/*.v2.md`，生成
  - `docs/samples/v2-preview.html`
  - `docs/samples/v2-preview.json`
- `test.js`：两个样本的结构回归

## 使用

```powershell
node tools/v2/test.js
node tools/v2/build.js
node tools/v2/build.js --check
```

`--check` 只校验生成文件是否与 `.v2.md` 同步，不写入；在 CI 中可在构建后运行。

然后打开 [docs/samples/v2-preview.html](../../docs/samples/v2-preview.html)。

## 已覆盖

- frontmatter：id/date/edited/title/authors/topics/format
- 段落、`.TI` 等块级属性
- `#`–`######` 标题
- `-` / `1.` 列表，含缩进嵌套
- `>` 引用
- `:::table`（thead/tbody、`header=false`、`colspan`/`rowspan`、caption、`|>` 行属性）
- `:::columns {.suitcase}`
- `:::quote`（source 输出 `<cite>`）
- `:::container` / `:::note` / `:::figure` / `:::html`
- 代码块
- `**` / `*` / 反引号代码 / 链接 / 图片 / span / `q` / ruby / `code[...]` / `raw[...]`
- `.ara` / `.naskh` 行内自动补 `lang=ar dir=rtl`

## 尚未覆盖

- 表格行属性的完整语法
- 多 `<rt>` / 复杂 ruby

## 新增文章

只需在 `docs/samples/` 新建一个 `.v2.md` 文件，不再需要修改 `blogs/blogs.js`：

```text
docs/samples/my-new-post.v2.md
```

frontmatter 至少包含：

```yaml
id: my-new-post
date: 2026-11-26
title: 新文章标题
authors:
  - user: BLOG_OWNER
    role: FirstAuthor
format: 2
```

然后运行：

```powershell
node tools/v2/build.js
node tools/v2/build.js --check
node tools/v2/test.js
```

`compiled.js` 会先覆盖同 id 的旧文章；如果 v2 id 不存在，则自动追加为新文章，参与排序和分页。

## update.bat

根目录的 [update.bat](../../update.bat) 提供交互菜单：

1. 编译并打开指定博客；
2. 删除指定博客；
3. 修改指定博客标题；
4. 全量构建并运行测试；
5. 退出。

删除会同时处理 v2 文件和旧的 `blogs.js` 条目；如果 `test.js` 仍引用该文章，会提示手动删除对应测试块并跳过本次测试。标题修改会同步更新 v2 frontmatter 和旧的 `blogs.js` 标题。

对应的底层命令在 [admin.js](admin.js)：

```powershell
node tools/v2/admin.js delete <id>
node tools/v2/admin.js title <id>
```

## 页面接入

`BlogSpace.html` 已在 `blogs.js` 之后加载 `blogs/v2/compiled.js`。构建脚本会把样本中匹配的文章标记为 `format: 2` 并注入 `html`；`js/generate.js` 对这类文章直接插入预编译 HTML，其余文章仍走 v1 `parseMixed()`。

当前已接入页面的是 28 篇 v2 正文。

## 当前阶段

这是 v2 重写的 bootstrap 与首批页面接入。下一步是补全嵌套列表、更多组件、迁移脚本，并把 25 篇 v1 文章逐步迁到 v2。
