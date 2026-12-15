# Javen 的个人网站

[打开网站](https://ste1venn.github.io/) · [查看发布进度](https://github.com/Ste1venn/Ste1venn.github.io/actions/workflows/pages.yml)

我在 SP1 做人才数据系统与 AI 初筛评测——「实习项目」是同一条管线：报名表 → 渠道看板 → 身份合并 → 初筛评测 → 去重寻访 → 预约同步 → 官网检索；「思考」按数据与口径、AI 与协作、写与学三条路径读。

## 首页与栏目

首页和各栏目由 [build.js](build.js) 共用模板从 Markdown 生成，滚动导航和 3D 交互在 [assets/home.js](assets/home.js)。替换模型和静态预览图时更新 `docs/assets/model.glb`、`docs/assets/hero-blender.png`，纸张纹理在 `docs/assets/paper.png`，Blender 源文件在 `docs/blender/`，Three.js 在 `docs/vendor/`。构建时运行资源会复制到 `dist/`，Blender 源文件留在仓库。

实习管线、作品、思考和关于我分别位于 `/cases/`、`/works/`、`/notes/` 和 `/about/`。原 [Javen-s-Web Pages](https://ste1venn.github.io/Javen-s-Web/) 保留，后续在本仓库更新。

## 用表单更新

1. 用 GitHub 登录 [Pages CMS](https://app.pagescms.org/)，安装时只授权 `Ste1venn/Ste1venn.github.io`。
2. 打开该仓库的 `main` 分支。在「实习栏目和自我介绍」改一句话定位、简介、GitHub 地址、联系方式和关于我（联系方式留空时只显示 GitHub）。
3. 在「实习项目」「作品集」或「思考」里新建、编辑或删除文章。封面建议用 16:9 的横图；案例封面建议用能讲清机制的线条图，并填写「封面机制说明」。
4. 保存后 GitHub Actions 会先校验再更新网站。校验不过时页面不会发布，先看 Actions 日志里的字段名再改。

想暂时从网站撤下作品，勾选「暂不展示」。仓库是公开的，草稿、上传文件和提交记录仍可被访问，请勿保存私密内容。

## 字段约定

- 每篇文章都要有 `date`（发布日期，表单里用日期选择器）和 `summary`（能独立摘读的一两句）；案例另有 `stage`（管线阶段）、`stageLine`（管线一句话，点明这一阶段帮谁判断什么，不复读 `summary`）、`evidence`（已做的过程事实与下一步验证，不编数字）、`coverAlt`（封面机制说明，与 `cover` 成对填写）。排序仍用 `order`（数字越小越靠前），留空时按日期新到旧。
- 互动示例只保留改一个量、看到结果的四种：`counts`（净新增计数）、`orders`（均值与中位数）、`threshold`（门槛拖动）、`capacity`（复核预算）。其余情况留空，页面靠机制图与正文静态阅读。
- 笔记的 `topic` 只填三条路径之一：数据与口径、AI 与协作、写与学；`category` 写更具体的话题。

## 直接用 GitHub 更新

- [修改实习栏目和介绍](https://github.com/Ste1venn/Ste1venn.github.io/edit/main/content/about.md)
- [实习项目](https://github.com/Ste1venn/Ste1venn.github.io/tree/main/content/cases)放案例。栏目标题、时间和概述在 `content/about.md`；管线顺序就是案例编号 01–06，改顺序要同时改 `order`。
- [思考](https://github.com/Ste1venn/Ste1venn.github.io/tree/main/content/notes)放短文。填上 `related: evaluation`，就会自动与 `evaluation.md` 双向关联。项目撤下后链接自动隐藏。案例和个人作品请用不同的文件名（校验会检查 slug 跨集合唯一）。
- [管理已有作品](https://github.com/Ste1venn/Ste1venn.github.io/tree/main/content/works)，每件作品对应一个 Markdown 文件。编辑后点 **Commit changes**，或从文件菜单选择 **Delete file** 删除。
- [上传图片](https://github.com/Ste1venn/Ste1venn.github.io/upload/main/uploads)，然后在封面栏填 `/uploads/文件名.webp`，后缀与图片一致。
- [新建作品](https://github.com/Ste1venn/Ste1venn.github.io/new/main/content/works)，文件名用 `my-project.md` 这样的格式，粘贴下面的模板。已有作品改名时，保留文件名能让详情页地址不变。

```markdown
---
title: 我的新作品
date: 2026-12-12
year: 2026
category: 交互设计
summary: 一句话说明这个作品解决了什么问题，能独立摘读。
order: 2
draft: false
---

这里写作品详情，可以分段，也可以加图片和链接。
```

可选的封面和外链写在第二个 `---` 之前。正文中的图片可用 `![图片描述](/uploads/example.jpg)`。案例模板另加 `stage`、`stageLine`、`month`（正文能证才填）、`evidence`、`coverAlt`、`status`、`outcome`。

案例封面是 SVG 时，分享卡片用仓库内的光栅图：改完 SVG 后运行 `npm run og` 重新生成并提交 `assets/og/<案例文件名>.png`（1200×630，脚本用本机 Chrome 渲染；CI 只校验文件存在，不重新渲染）。

## 笔记与案例

在实习栏目设置里用 `journal: four-months` 指定实习手记（管线总览），留空就隐藏。其余笔记按三条路径各推荐排序最靠前的一篇并展示摘要。用 `related: metrics, identity` 可同时关联多个项目。

[全部思考](https://ste1venn.github.io/notes/)提供三条路径筛选和正文搜索，多个关键词用空格分隔；正文索引在第一次搜索时才加载，关掉脚本也能读全列表。正文里的二级标题会自动生成桌面阅读目录。

```markdown
---
title: 我为什么改了这个决定？
date: 2026-12-12
topic: AI 与协作
category: 项目复盘
summary: 一句话写清结论与依据，脱离上下文也能被引用。
order: 5
---
写下当时碰到的问题。

## 改变想法的证据

这里是正文。
```

实习案例用 `status` 标进展、`outcome` 说明交付与局限，页面末尾「证据与下一步」只写过程事实和待验证项。互动演示使用虚构数据，必须在页面上标明，请避免上传内部截图、原始记录、真实评测数字或个人资料。演示逻辑在 `assets/demos.js`。

## 本地预览

安装 Node.js 22+ 和 Python 3，运行 `npm ci` 后执行 `npm run preview`（自带 `node validate.js` 校验与构建），打开 http://127.0.0.1:4173/ 。只改内容时也可以先跑 `node validate.js` 再 `npm run build` 并刷新页面。`npm run build` 会重新生成 `dist/` 并自动检查站内链接、资源、canonical、OpenGraph 和 sitemap。请直接编辑 `content/` 中的内容。
