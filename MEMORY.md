# MEMORY

## GOAL
把个人网站从「6 张等权案例卡片 + 时间断裂」改成一条可转述的管线主线，补齐日期、证据、联系路径与可引用性，并让构建自带校验；不改技术栈、不改任何现有 URL、不编造数字与个人信息。

## TRIED
- 基线：main 01f35b5，`npm ci && npm run build` 通过；全仓只有 4 次提交（2026-12-12 同日）。
- 并行 scout 三路盘点（内容/构建/视觉）后定案，再全量重构。
- 封面：先写脚本批量生成 6 张机制线条图（黑白灰 SVG），再逐张核对与正文一致。
- knot：cwebp 降质 + 880w 小图（140KB）作 srcset 小档，1480w 桌面档保留。

## KNOWN
- 内容四分工不变：`content/about.md`、`cases/`、`works/`、`notes/`；Pages CMS（.pages.yml）与 GitHub 网页编辑仍是更新入口，新增字段必须同步两处。
- 管线顺序：报名表→渠道看板(01)→身份合并(02)→初筛评测(03)→去重寻访(04)→预约同步(05)→官网检索(06)。编号 = 管线阶段，不是时间排名；月份只填正文能证的（01 九月起、02 十一月、03 十二月），其余留空由日期兜底。
- 三条笔记阅读路径由原 topic 收敛：数据与增长→数据与口径；AI 与产品、协作与决策→AI 与协作；学习与表达→写与学。slug/URL 不变，只改 topic 文本与首页推荐方式。
- Demo 收敛为真交互白名单 `counts/orders/threshold/capacity`（改一个量、看到结果）；其余 4 个按钮切文案 demo 已从 frontmatter 删除，页面保留机制图与正文静态阅读。
- 日期回填方法：逐文件执行 `git log --follow --diff-filter=A --pretty=format:%ad --date=short -- <file>` 取首次出现日。本仓 4 次提交全在同日，故全部回填 2026-12-12 —— 这是入库日不是写作日，详情页只显示日期，不断言写作时间；后续新文在 CMS 选日期即可。
- 签名元素 = 管线编号与细线母题；两个亮点已落地：(a) 首页管线线随滚动生长（`assets/pipeline.js`，reduced-motion 时静态完整）(b) 每案例页机制总图（flow figure 紧跟导语，正文前）。
- 联系方式：about.md 可选 `contact` 字段；缺失时只显示 GitHub（含页脚）。不编造邮箱/电话。
- 归档页不再把 27 篇正文塞进 data-text；改为 `dist/notes/search-index.json` 首次输入时按需 fetch，无脚本时全列表可读。
- 校验在 workflow 构建前执行 `node validate.js`：必填、slug 跨集合唯一、demo 白名单、cover 存在、本地链接不断、date 格式。MEMORY.md 不进 dist（只在仓库根目录）。

## NEXT
- 业主决定：`contact` 填什么（邮箱或链接）；各篇 date 是否按真实写作日回填（现为入库日 2026-12-12）；`discovery/visits/search` 三案例的月份是否补填。
- 业主在 Pages CMS 里确认新字段（date 日期选择器、stage、coverAlt、evidence、contact）表单可用。
- PR 合并后下一次推送验证 Pages 部署；search-index.json 与 sitemap lastmod 随构建更新。

## 第 2 轮（2026-12-12，分支 round2-master-polish，基于 main@4767961）

### TRIED
- 通读全部正文（about+cases+works+notes 共 38 篇）与 build/validate/CSS/JS，逐页核对 dist 的 description/og/JSON-LD/sitemap；半角标点夹中文、全角标点逐项扫描无命中，数字账（matched 28/12/12/48、source-mix 辛普森三段、review-queue 60/126 分钟、StatPick 36×3=108 与 30+25+25+20=100）逐条复算一致。
- 浏览器在 1440/390/380 三档逐页截图（首页/归档/案例/长笔记），`scrollWidth == clientWidth` 全过；380px 页眉页脚实测无溢出。关 JS：WebKit harness 无脚本拦截 API，改以静态产物核验——归档 27 条条目、案例正文与机制图均在静态 HTML 中，搜索框/筛选器以 hidden 呈现、demo 为空 div，脚本仅做增强。
- 图片：statpick.webp 1584w/265KB → 1280w/131KB、website.webp 1920w/91KB → 1280w/34KB（cwebp q82，后者暗部占比 4.1% vs 原图 4.3%，无损内容）；dist 1.4MB → 1.2MB。knot.webp 保留原图（srcset 已让多数访客取 880w 小档，再压会伤细线）。
- 新校验做负测试：related 指向不存在、2026-02-30 不存在日期、stage 错字、coverAlt 无 cover 四种坏数据均被拒并报字段名。

### KNOWN
- 文案与实现脱节已修正：personal-website 的「学习与表达」旧路径名、「第一段出现在首页」（实为摘要推荐位）、「打开归档即下载全部正文、索引拆分待以后做」（已实现延迟加载）三处与代码矛盾的描述；ibeauty summary「下载之后还能接着改」与正文「结构待验证」矛盾，改为待验证口径；discovery「六个人/四个」原无前提，现补「十人命中、六人返回」与机制图数字对齐；after-the-click「当面试一次」、four-months「三次改动」、about intro「AI 评测」同类小错一并修。
- outcome（页首）与 evidence（页尾）的重复表述已去重（metrics/identity/discovery/visits/search），evidence 只留过程事实与下一步，不再复读交付句。
- 案例机制图 figcaption 与 img alt 逐字相同（读屏重复）已删 figcaption，只留 alt；og:image 指向 SVG 在多数分享渠道不渲染，SVG 封面回退 knot.webp，webp 封面保持案例图。
- 首页管线列表右列语义定为「工作月份」：discovery/visits/search 无 month 时留空，不再用入库日 2026-12-12 冒充月份（日期仍在下方卡片与详情页）。
- works 四件补 coverAlt（按图实看图填：StatPick 黑封面波纹、reader 代码符号卡、iBeauty 文档样张、本站首页浏览器界面），build/validate/CMS 同步：有 cover 必填 coverAlt、无 cover 不留。
- validate.js 扩面：works summary 必填（与 README「每篇文章都有 summary」对齐）、date 真实日历校验、stage 六阶段白名单、month/order 类型、cover 的 /uploads/ 前缀、link 的 http(s) 前缀、related 与 about.journal 指向存在、文件名 slug 格式；.pages.yml 同步 works summary 必填、coverAlt 与 cover 成对（required:false + 校验兜底）、notes 表单 topic 提前到 category 之前；`npm run preview` 自带校验。
- CSS 去重与死代码：.meta/.question/.prose blockquote/.prose h2 的重复定义合并（对比度终值 #595959/#767676 保留）、删 .choices 按钮样式（demo 已全改滑杆/勾选）、.search-example、.study .detail、#notes .row:first-child、页尾冗余两行；button:focus-visible 补齐（原仅 a）、搜索框 placeholder 定色 #595959、.cover span #bbb→#767676、prefers-reduced-motion 补 translate 清零与 hover transform 禁用（箭头方向的 rotate transform 不动）。
- demos 文案与图对齐：counts 补「10 份合并重复后剩 8 人」（机制图同数）、threshold 标签「高于此档」改为「从第几档起」（与 output 一致）；三张 SVG 的 #777 小字（4.48:1）加深为 #595959。
- 三条阅读路径首页推荐核对：数据与口径领读 source-mix、AI 与协作领读 review-queue、写与学领读 spoken-outline，各路最强一篇成立，未改 order。

### 仍存疑（未改，原因写死）
- 首页管线仍只有「编号+阶段名+月份」，每阶段一句话由下方卡片 summary 承担；没有给管线单加描述句，因为无现成字段（要同步 frontmatter+CMS+六篇新文案）且与卡片区重复。four-months 手记卡位于管线与卡片之间同理保留：它讲贯穿四个月的同一虚构申请人，与分阶段卡片角度不同，不是复读。
- 案例页机制总图与正文讲同一机制：图是索引、正文是展开，重复在体例内可接受；本轮只删了图注与 alt 的逐字重复，未删图或文。
- 案例社交卡 og:image 用通用 knot 而非逐案图：零生产依赖下 CI 没有 SVG→PNG 光栅器，SVG og 图在多数渠道不渲染，这是机制限制不是偏好。
- knot.webp 1480w/376KB 仍是最大单文件：主要由 og:image 与大屏 Retina 的 1480w 档消费，多数访客走 880w srcset；重压细线有损，保真优先。
- CSS 未压缩（约 21KB）：零依赖构建无压缩管线，手写维护期接受；无脚本时 demo 仍是空位（正文与机制图可读），这是刻意的降级而非缺失。

## 第 3 轮（2026-12-12，分支 Ste1venn/javen-web-round3，基于 main@716d056）

### 5 处差距终局裁决
1. **首页管线一句话——改，新增必填 `stageLine`。** 管线行原只有编号+阶段名+月份（discovery/visits/search 月份为空），阶段名抽象，首访者须滚到卡片区才知每步替谁做什么。`stageLine` 写「帮谁判断什么」（如渠道看板：帮看渠道的人判断多出来的一行是提交还是新人），与下方卡片 `summary` 的设问句分工不同：索引行答职责、卡片答要解的题，不构成复读；六句全部出自各篇正文已有事实，无新数字。validate 必填、Pages CMS 必填（summary 之后）、README 字段约定同步。版式为阶段名下一行灰字；390px 实测月份须 `white-space:nowrap`+`flex:0 0 auto` 防逐字折行，metrics 的长月份会让该行行文变窄（3 行），无溢出。
2. **案例 og:image——改，走光栅化路线 (a)。** 新增 `scripts/make-og.mjs`：用本机 Chrome 把六张 SVG 封面渲染为 1200×630 PNG 入库 `assets/og/<slug>.png`（14.8–39.1KB/张，共约 177KB），build 引用、validate 校验存在（缺失报错指名）、README 写更新流程。CI 不重新渲染（无光栅器），只验存在：可复现性以入库文件为准，脚本只保证来源可追溯，不同系统字体差异只影响重生成时的抗锯齿细节。笔记与首页继续回退 knot.webp，works 继续用各自 webp 封面。附带：全站补 `twitter:card`/`twitter:image`，Article JSON-LD 补 `image` 字段。
3. **机制图与正文同题——逐案裁决，不删图。** 六篇正文表格（周三同期对照、拆人虚构记录、三份虚构档位差、三决定表、三轮运行表、摘句改写表）与六图信息均不同构，图复刻的是段落流程不是表格；删图还会连带首页卡片封面降级。逐案处置：identity（结构图）、visits（分页失败路径）原样保留；metrics 图下补「还没核清的重复：保留线索，等人核对」；discovery 图下补「挡住的是地址不是人：同址不同成员仍分开看」并同步 coverAlt；evaluation 删空 `<text>` 节点、「待核实」标注从一档柱改到门槛线（与 coverAlt「门槛附近单列待核实」一致）；search 图下补「往期页面留着，过期入口收回」并同步 coverAlt。
4. **knot 1480w——保留档位、修 `sizes`（名实不符是真缺陷）。** 实测 hero 在 1440/DPR2 下 CSS 宽只有 413px（wrap 封顶 1180px），旧 `sizes="…35vw"` 却按 504px 估算，×2=1008>880 迫使浏览器选 1480w/376KB——多数 Retina 桌面访客实际多付 236KB。改按封顶计算：`(max-width:760px) 74vw, (max-width:1388px) 29.75vw, 413px`。复测：1440/DPR2→880w 小档、1440/DPR3→1480w（确有需要才选大档）、390/DPR2→小档。1480 原文件继续兼作 og:image，不删。
5. **CSS 未压缩——不做，终局。** 实测 site.css 20681B、gzip 5697B；空白压缩样本 17780B、gzip 5006B，上线只省约 0.67KB。零依赖手写正则有误伤字符串/`calc()` 的风险且损可读性，不值得。本轮改删死样式（.dots/.events/.missing 共 7 行及媒体查询残留），收益可验证、零风险。

### 新发现与修复
- 第 2 轮自称已去重的 evidence 仍有近逐字复读：metrics/identity/discovery/search 的「已做」与 outcome 同义（固定快照、人/申请/事件分开存、前移到名单前、本地原型完成）。按正文已有过程事实改写五篇 evidence（metrics 改三条已知答案记录先写预期；identity 改原始记录与编号保留、时间标来源、只读回源表；discovery 改补录再导入新增为零、共用地址只记地址；visits 补删除失败保留对应关系；search 改事实单点维护指过去的做法）。evaluation 的 evidence 是方法细节，与 outcome 不复读，未改。
- 对比度三处未达 AA 已修：nav hover `#777` 白底 4.48:1 → `var(--gray)` #666（5.74:1）；`.prose li::marker` #777→#595959；`.meta span` 分隔符 #767676 在 journal 灰底 #f5f5f5 上仅 4.17:1（小字未达 AA）→#595959（灰底 6.42:1）。SVG 小字 #595959/#555 在 #f5f5f5 上 6.42/6.84:1 均达 AA，未动。
- StatPick demo 复选框默认蓝色与黑白站脱节，补 `.check-label input { accent-color: var(--ink) }`（实测 rgb(17,17,17)）。
- 卡片封面原首张豁免懒加载，works 首件（131KB、折叠以下）仍被急加载；改为全部 `loading="lazy"`，hero 由 `fetchpriority=high` 单独保障。
- hero 高度属性 713 与图片实测 880×714 不符，改 714。
- 文案：38 篇全量通读+数字复算无误（source-mix 辛普森三段、review-queue 60/126 分钟、matched 28/12/12/48、weekly-report ±25%、denominator 100%/1.6 件、two-hours +5pp）。after-the-click 的 267+11≠334 是未列全渠道非矛盾，未改（改数即编造）。第 2 轮改过处口吻自然，无新矛盾。
- 死代码复扫：build.js/demos.js/archive.js/pipeline.js/reader.js 无死分支；六张 SVG 无脚本节点（`<script>` 零命中）。颜色/字号字面量仍多（#555 等十余处），本轮不做全量 token 化：单一作者维护期字面量可读性更高，全量替换的回归面大于收益，记为终局决定。

### 验证方法（停轮依据）
- 浏览器三档 1440/390/380 逐页截图：首页、归档、6 案例、4 作品、长笔记 four-months/source-mix/review-queue；全部页面 `scrollWidth==clientWidth`。
- 关 JS：ego-browser 无脚本拦截 API，以「剥离全部 `<script>` 标签的 dist 副本」在真实浏览器渲染验证——归档 27 条全在、搜索/筛选 hidden、案例正文与机制图完整、demo 空位不留白洞、dock 不生成；与静态产物核验一致。结论：无脚本时全站可读，脚本仅增强。
- 键盘：归档焦点序完整、搜索键入即筛、metrics 滑杆方向键可调且 live 区更新、dock 链接聚焦即展开（13px/#111）、range/checkbox 键盘可用。
- validate 新负测试：删 stageLine、删 og PNG 均被拒并报字段名/路径，恢复后通过；`npm run build` 通过；sitemap 39 条 URL 与改动前一致（无文件名/结构变更）。

### 仍存疑（终局决定，不再重开）
- 笔记 OG 仍回退通用 knot、works OG 用 webp：逐篇 27 张笔记 OG 的维护成本与收益不匹配；webp 封面在 X/Facebook/LinkedIn 均可渲染。日后如需，再按案例同法扩展脚本。
- demo 无 JS 时为空位：静态结论在正文表格中已有等价呈现，加 `<noscript>` 只会复述正文，不加。
- 搜索只索引标题+正文（不含 summary）：与输入框提示一致，如实命中非缺陷；若要搜摘要需改口径并改提示语，留待业主决定。
- discovery/visits/search 月份仍空、日期仍为入库日、contact 留空只显示 GitHub：业主已定，不动。
- 本轮之后无已知实质残留：剩余项均为上列已裁决取舍（每项有二选一证据或业主决定在案）。若后续审出新实质问题，仍按「逐页审→修→PR」循环重开新一轮。

## 第 4 轮（2026-12-12，分支 Ste1venn/javen-web-round4，基于 main@35aa5e1）

### 审计覆盖（停轮确认前独立重审，方法与结论）
- 文案：38 篇全量通读（about+6 案例+4 作品+27 笔记正文与 frontmatter）。数字复算全过：metrics 600/10=60、600/4=150、12 对 20/8/25 的 −40%/+50%/48%；source-mix 三段 30%/35%、10%/11.25%、26→16 与 30.25 期望值、+4.25/−14.25pp 闭环；review-queue 60/126 分钟、漏 6/1、最差顺序 3 份符合；matched 表 28/12/12/48 与第二组 20/5 差 15；denominator 100%/1.6；weekly-report ±25%；StatPick 36×3=108、30+25+25+20=100；discovery 十人命中六人返回。半角标点夹中文扫描只命中列表号、小数、千分位与表格对齐符，非缺陷。六案例 summary/stageLine/outcome/evidence 互不复读、不矛盾。
- 导出：脚本逐页核 37 个详情页的 description/og:description/og:title/og:url/canonical/twitter:card/twitter:image 与 JSON-LD（headline/description/datePublished/url/image），与 frontmatter 逐一相等、零错误；首页 Person JSON-LD、归档描述正确；sitemap 39 条 URL 与线上逐条一致（curl 实测两方相同）、lastmod 全为入库日；六张案例 OG PNG 均为 1200×630（14.8–39.1KB），逐张看图与对应 SVG 封面同图。
- 排版：ego-browser 三档 1440/390/380 逐页截图 15 页（首页、归档、6 案例、4 作品、four-months/source-mix/review-queue），45 次加载全部 `scrollWidth==clientWidth` 且无元素越界；重点看了首页 hero 与管线、案例机制图与 demo、归档筛选、管理页表格、长文标题分行与桌面 dock，均无溢出、无标题挂尾异常。
- 无障碍：键盘走查归档全序（品牌→导航→搜索框→筛选按钮），搜索键入「报名率」只剩 source-mix 且 URL 带 q；metrics 滑杆方向键可调、live 区更新（seen=2 → 净新增 6、¥100）；StatPick 复选框空格可切换；焦点为 2px dashed；dock 链接聚焦即展开为 13px/#111。对比度按实测色值复算全部文字达 AA：#666 白底 5.74、#595959 白底 7.0/灰底 6.42、#606060 demo 灰底 5.77、#555 灰底 6.84、placeholder #595959 7.0、nav hover #666 5.74、button 白字黑底 18.88；72px 封面回退数字 #767676/#eee 为 3.91，按大字 AA（3:1）过且现站无此渲染；blockquote 边框 #999 是装饰边、正文 #222 达 15.91。reduced-motion 实测：matchMedia 命中、管线生长脚本不注入只留完整黑线、scroll-behavior 变 auto、translate/transition 清零，切回 no-preference 恢复。alt/coverAlt 与图实逐张核：四件 works 封面 webp 与六张案例 SVG/OG 均与 coverAlt 相符（StatPick 黑封面波纹、reader 三叠卡代码符号、iBeauty 的 Aa 与页眉、本站首页界面）。
- 降级：剥全部站点 `<script>` 的 dist 副本在真实浏览器渲染——归档 27 条全可见、搜索与筛选保持 hidden；六案例机制图 naturalWidth>0 且正文、表格完整；demo 为空位但正文表格等价信息在；首页 6 段管线静态完整、无生长层；dock 不生成。注：浏览器探针报每页有 1 个 script，是 ego 自动化注入脚本，站点脚本确已剥离（无 dock/无 demo 内容/筛选 hidden 可证）。
- 性能：dist 共 1.31MB；site.css 20517B（gzip 5659B，不压缩的裁决不变）。knot 选档冷缓存实测：1440/DPR2 与 390/DPR2、380/DPR2 均选 880w 小图（143KB），1440/DPR3 选 1480w。同一 profile 里先下过大图再缩窗会复用缓存大图，属 UA 允许的缓存复用、冷访问不付此费，不算缺陷。首页卡片图全 lazy，hero 有 fetchpriority=high；案例机制图与作品详情图在首屏 lead 内保持急加载。
- 构建/CMS：validate 正测试通过，隔离副本九项负测试全拒并报字段名——删 stageLine、date 2026-02-30、stage 错字、cover 无 coverAlt、coverAlt 无 cover、related 不存在、缺 OG PNG、demo 非白名单、works 封面无 coverAlt；恢复通过。.pages.yml 四表字段与 validate 必填一致（cases 六必填全对齐），README 模板与字段约定逐一对齐，workflow 为 push/PR/main+手动触发、PR 不部署。CSS 75 个类在 dist HTML/JS/build 中全有引用，build.js 无未用常量，六张 SVG 无脚本节点与空文本节点。

### 发现并修复（1 处实质缺陷）
- evaluation 案例 threshold demo 的 caption 写「人工推荐 15 份」，但演示样本只有案例正文表格的三份虚构申请、漏人统计也只算这三份；「15 份」是 capacity demo（review-queue 数据：人工推荐 15 份）沿用旧评测 demo 时残留的数字，与本页正文和 demo 内样本自相矛盾。改为「取案例正文的三份虚构申请」，`assets/demos.js` 一行。改后 `node validate.js` 与 `npm run build` 通过，URL 不变。

### 仍存疑（未改，原因写死）
- `content/about.md` 的 `date` 字段无人消费：build 从不读 profile.date，.pages.yml 的 about 表单也没有该字段，validate 也不要求它。删或留对渲染零影响，本轮只记录不删——是否给 about 正规加日期字段（连同 CMS 表单与消费方）留待业主决定，不为清理而清理。
- knot 先大图后小窗的缓存复用、笔记 OG 回退 knot、demo 无 JS 空位、CSS 不压缩不 token 化、月份留空与入库日、contact 留空：均为前几轮已裁决取舍，本轮实测未发现新的失败证据，不重开。
- 本轮除上列 caption 一处外无其他实质缺陷；该处修复合并后，可按停轮规则收束——后续若再审出，将按同一流程重开新一轮。

## 第 5 轮（2026-12-12，分支 Ste1venn/javen-web-round5，基于 main@c81f7d9，含 PR #4）

### 第 0 项清理（协调者已裁决，先行执行）
- 删除 `content/about.md` 的 `date` 字段：删前 grep 全仓证实无人消费（build 从不读 `profile.date`、`.pages.yml` about 表单无此字段、validate 不要求）；删后 `node validate.js` 与 `npm run build` 通过，dist 与删前基线逐字节相同（全部 URL 与渲染不变）。

### 审计覆盖（独立重审，方法与结论）
- 文案：38 篇全量通读（about+6 案例+4 作品+27 笔记正文与 frontmatter，案例六篇逐字、作品四篇与数字型笔记逐字、其余笔记通读）。数字独立复算全过：metrics 600/10=60、600/4=150、12 对 20/8/25 的 −40%/+50%/48%、差十三人；source-mix 三段 30%/35%、10%/11.25%、合计 26→16、期望 30.25、+4.25/−14.25pp 闭环、少十个报名/多七个/少六十人；review-queue 60/126 分钟、漏 6/1、剩 11 份、最差 3 份；matched 28/12/12/48 与第二组 20/5 差 15、合计换手 24（最多 80）；denominator 8/(4×2)=100%、8/5=1.6；weekly-report ±25%；two-hours +5pp；time 一天等待/三天延迟；StatPick 36×3=108、30+25+25+20=100、前三步满分 80；discovery 十人命中六人返回；after-the-click 267+11 未列全渠道（56 次无归属），沿用第 3/4 轮「非矛盾」裁决。四演示算术逐项核：counts seen=4 时净新增 4、¥150 与正文一致；orders 含团购均值 ¥1402.9/中位数 ¥270、去掉后 ¥253.6/¥250；threshold 三样本与 evaluation 正文表格逐格一致（默认门槛 3 档、拖到 4 档复现正文「漏掉一次」）；capacity 四版 10/14/17/21 与 review-queue 一致、区间公式在 slots=10 时给出 3–10 份。六案例 summary（问题）/stageLine（职责）/outcome（交付）/evidence（过程事实+下一步）互不复读、不矛盾。半角标点夹中文扫描零命中；search.md 一处「#过了半年」经源文件核对为误报（源文件无此字符，系终端输出折行，渲染标题层级正常）。
- 导出：脚本逐页核 37 个详情页的 description/og:description/og:title/og:url/canonical/twitter:card/twitter:image 与 JSON-LD（headline/description/datePublished/url/image），与 frontmatter 及预期 og 规则逐一相等、零错误；首页 Person JSON-LD、归档描述正确；sitemap 39 条 URL 集合与预期完全一致、lastmod 全为入库日 2026-12-12；六张案例 OG PNG 均为 1200×630（14.8–39.1KB）。
- 排版：ego-browser 三档 1440/390/380 × 15 页（首页、归档、6 案例、4 作品、four-months/source-mix/review-queue）共 45 次加载，全部 `scrollWidth==clientWidth` 且无元素越界；截图抽查首页（1440/390）、metrics 案例、归档（390）版式正常。
- 无障碍：键盘走查归档焦点序（品牌→导航→搜索框），搜索「报名率」只剩 source-mix 且 URL 带 q；metrics 滑杆方向键 seen 0→2、live 区净新增 8→6、¥75→¥100；StatPick 复选框空格可切换（均值 ¥253.6/中位数 ¥250）；checkbox/range 用 UA 默认 outline（`:focus-visible` 命中、CSS 2px dashed 只覆盖 a/button，焦点仍可见，搜索框由 `.lookup:focus-within` 边框指示，未判缺陷）。对比度按实测色值复算全部文字达 AA：#666 白底 5.74、#595959 白底 7.0/灰底 6.42、#606060 demo 灰底 5.77、#555 灰底 6.84、placeholder #595959 7.0、nav hover #666 5.74、button 白字黑底 18.88；72px 封面回退数字 #767676/#eee 3.91 按大字 AA 过且现站无此渲染。reduced-motion 实测：matchMedia 命中、管线生长脚本不注入只留完整黑线、scroll-behavior 变 auto、transition 清零。dock 在 1440 下聚焦展开 13px、当前项 #111。alt/coverAlt 与图实逐张核：四件 works 封面（StatPick 黑封面波纹、reader 三叠卡代码符号、iBeauty 大号 Aa 与 iBeauty/Typography 页眉、本站首页界面）与六张案例机制图（含 metrics 图上 10 份→8 位→4 位与正文/demo 一致）均相符。
- 降级：剥全部站点 `<script>` 的 dist 副本在真实浏览器渲染——归档 27 条全可见、搜索与筛选保持 hidden；六案例机制图 naturalWidth>0（SVG 内在宽 248）且正文、表格完整；demo 为空位但正文表格等价信息在；首页 6 段管线静态完整、无生长层；dock 不生成。
- 性能：dist 共 1,313,682B（删两条死 CSS 后）；site.css 20,376B（不压缩裁决不变）。knot 选档清缓存实测：1440/DPR2、390/DPR2 均选 880w 小图，1440/DPR3 选 1480w（同 profile 先下大图再缩窗复用缓存大图，UA 允许，沿用第 4 轮裁决）；首页卡片图 10 张全 lazy，hero 有 fetchpriority=high。
- 构建/CMS：validate 正测试通过，隔离副本十项负测试全拒并报字段名（删 stageLine、date 2026-02-30、stage 错字、cover 无 coverAlt、coverAlt 无 cover、demo 非白名单、缺 OG PNG、related 不存在、works 封面无 coverAlt、journal 不存在）；`.pages.yml` 四表必填与 validate 一致（notes topic 表单必填、validate 以默认「其他」兜底，属表单更严的既有分工）；README 字段约定与模板逐一对齐；workflow 为 push/PR/main+手动触发、PR 不部署、构建前先 validate。
- 死代码：CSS 75 个类在 dist HTML/JS/build 中全有引用；六张 SVG 无脚本节点与空文本节点；build/demos/archive/pipeline/reader 无死分支。但元素/结构选择器扫描发现 2 条永不命中的规则（见下「发现」），第 4 轮按类名扫描未覆盖此类。

### 发现并修复（1 组、2 条死 CSS 规则）
- `.flow figcaption`（第 2 轮删图注后遗留的孤儿规则）与 `.prose + .external`（build 模板从不产生该相邻结构）在全部 dist 页面命中数为 0（浏览器 querySelectorAll 实测 + 模板结构核对），属死代码残留。删除两行后重建：HTML 与其余产物与基线逐字节相同，仅 site.css 少这两行（20517→20376B），validate 通过、URL 不变。.prose pre 当前无命中但作者可用围栏代码块产生，保留不算死代码。

### 结论与仍存疑
- 除上列 2 条死 CSS 外，本轮八个维度无实质缺陷；连同第 0 项 `about.date` 删除，本轮 PR 共删 3 行（2 内容/样式文件），渲染零变化。合并后可按停轮规则收束；若再审出，按同一流程重开新一轮。
- 既有裁决不重开：knot 缓存复用选大图、笔记 OG 回退 knot、demo 无 JS 空位、CSS 不压缩不 token 化、月份留空与入库日、contact 留空只显示 GitHub、after-the-click 渠道数未列全（非矛盾）。
