import { readFileSync, readdirSync, mkdirSync, cpSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { parse } from 'yaml'
import { Marked } from 'marked'

/* Javen 个人网站静态生成：内容在 content/，产物在 dist/。
   约定见 README.md 与 MEMORY.md；新增字段时同步 .pages.yml。 */

const escape = (s = '') => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const siteURL = 'https://ste1venn.github.io/'

function readContent(path) {
  const file = readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
  const parts = file.match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/)
  if (!parts) throw Error(`请检查 ${path} 开头的两行 --- 分隔符`)
  const data = { ...parse(parts[1]) }
  if (data.date instanceof Date) data.date = data.date.toISOString().slice(0, 10)
  return { ...data, body: parts[2].trim() }
}

const DEMOS = new Set(['counts', 'orders', 'threshold', 'capacity'])
const PATHS = ['数据与口径', 'AI 与协作', '写与学']
const PATH_BLURB = {
  '数据与口径': '先对齐口径和分母，再谈结论。',
  'AI 与协作': '把任务交给工具之前，先写清怎样算做完。',
  '写与学': '把一次判断讲清，也是一种检验。',
}
const CASE_STAGES = ['渠道看板', '身份合并', '初筛评测', '去重寻访', '预约同步', '官网检索']

const profile = readContent('content/about.md')
function collection(type) {
  const folder = 'content/' + type
  return (existsSync(folder) ? readdirSync(folder) : [])
    .filter(file => file.endsWith('.md'))
    .map(file => {
      const work = readContent(`${folder}/${file}`)
      const slug = file.slice(0, -3)
      if (!slug || slug.startsWith('.')) throw Error(`请给 ${file} 换个文件名`)
      if (!work.draft) {
        if (!work.title) throw Error(`请给 ${file} 填写 title`)
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(work.date ?? ''))) throw Error(`${file} 缺少 date（YYYY-MM-DD）`)
        if (work.cover && !String(work.cover).startsWith('/uploads/')) throw Error(`${file} 的 cover 必须以 /uploads/ 开头`)
      }
      return { ...work, slug, type }
    })
    .filter(work => !work.draft)
    .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity)
      || String(b.date || '').localeCompare(String(a.date || ''))
      || (b.year || 0) - (a.year || 0))
}
const works = collection('works')
const notes = collection('notes')
const cases = collection('cases')
const projects = [...cases, ...works]
const feature = escape(profile.feature || '实习项目')
const topic = note => note.topic || '其他'
const paths = PATHS.filter(t => notes.some(n => topic(n) === t))
const journal = notes.find(n => n.slug === profile.journal)
const duration = item => Math.max(1, Math.ceil(String(item.body || '').replace(/\s/g, '').length / 380)) + ' 分钟'
const plaintext = item => String(item.body || '').replace(/<[^>]+>/g, ' ').replace(/[#>*_`]/g, ' ')
  .replace(/\s+/g, ' ').trim()
const excerpt = item => String(item.summary || plaintext(item).slice(0, 100))
const headline = title => String(title).split(/(?<=[，？。])/u)
  .map(part => `<span class="phrase">${escape(part)}</span>`).join('')
const fmtDate = iso => { const [y, m, d] = String(iso).split('-'); return `${y} 年 ${Number(m)} 月 ${Number(d)} 日` }

/* 箭头三种：外链 ↗（出箭头）、内链 →（普通箭头）、下一页用带「下一页」文字的 →，不混用。 */
const arrow = direction => `<svg class="arrow ${direction}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 12H20M13 5L20 12L13 19"/></svg>`
const external = (label, url) => /^https?:\/\/|^mailto:/i.test(String(url ?? ''))
  ? `<a class="external" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${label}${arrow('out')}</a>` : ''
const github = external('GitHub', profile.github)
const contactHref = profile.contact ? (String(profile.contact).includes('@') && !/^https?:|^mailto:/i.test(String(profile.contact))
  ? `mailto:${profile.contact}` : String(profile.contact)) : ''
const contact = contactHref ? external(String(profile.contact).replace(/^mailto:/, ''), contactHref) : ''
const name = escape(profile.name)
const entryPath = w => `${w.type}/${encodeURIComponent(w.slug)}/`
const meta = w => [w.category, w.year].filter(Boolean).map(escape).join('<span> / </span>')
const asset = (path, base) => String(path).replace(/^\/?uploads\//, base + 'uploads/')
function prose(text, base) {
  const md = new Marked({ walkTokens(token) {
    if (token.type === 'image' || token.type === 'link') token.href = asset(token.href, base)
  } })
  return `<div class="prose">${md.parse(text)}</div>`
}

function personJsonLd() {
  const data = { '@context': 'https://schema.org', '@type': 'Person', name: profile.name, url: siteURL }
  if (profile.positioning) data.description = profile.positioning
  if (profile.github) data.sameAs = [profile.github]
  if (profile.contact && String(profile.contact).includes('@')) data.email = String(profile.contact).replace(/^mailto:/, '')
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`
}
function articleJsonLd(w, path, image) {
  const data = { '@context': 'https://schema.org', '@type': 'Article', headline: w.title,
    description: excerpt(w), datePublished: String(w.date), url: siteURL + path,
    author: { '@type': 'Person', name: profile.name, url: siteURL } }
  if (image) data.image = image
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`
}

function layout(title, description, base, content, path = '', ogImage = `${siteURL}assets/knot.webp`, extraHead = '') {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${siteURL}${path}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${siteURL}${path}">
  <meta property="og:type" content="${base === '../../' ? 'article' : 'website'}">
  <meta property="og:image" content="${ogImage}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${ogImage}">
  <link rel="icon" href="${base}assets/mark.svg">
  <link rel="stylesheet" href="${base}assets/site.css">
  ${extraHead}
</head>
<body id="top">
  <header class="wrap">
    <a class="brand" href="${base}"><img src="${base}assets/mark.svg" alt="" width="32" height="32">${name}</a>
    <nav aria-label="主导航">
      ${cases.length ? `<a href="${base}cases/">实习管线</a>` : ''}
      <a href="${base}works/">作品</a>
      ${notes.length ? `<a href="${base}notes/">思考</a>` : ''}
      <a href="${base}about/">关于我</a>
      ${github}
    </nav>
  </header>
  <main class="wrap">${content}</main>
  <footer class="wrap"><span>© ${new Date().getFullYear()} ${name}</span><span class="foot-links">${contact}${github}<a href="#top">回到顶部 ${arrow('up')}</a></span></footer>
</body>
</html>`
}

function caseMeta(w, i) {
  const stage = w.stage || w.category || ''
  const parts = [`管线 ${String(i + 1).padStart(2, '0')} · ${stage}`]
  if (w.month) parts.push(w.month)
  if (w.date) parts.push(fmtDate(w.date))
  return parts.map(escape).join(' <span>/</span> ')
}
function card(w, i) {
  const isCase = w.type === 'cases'
  const alt = w.coverAlt || (isCase ? w.title : w.title + '截图')
  return `<a class="project" href="../${entryPath(w)}">
    <div class="cover">${isCase ? `<small>${String(i + 1).padStart(2, '0')}</small>` : ''}${w.cover ? `<img src="${escape(asset(w.cover, '../'))}" alt="${escape(alt)}" loading="lazy">` :
      `<span>${String(i + 1).padStart(2, '0')}</span>`}</div>
    <div class="description">
      <h3>${escape(w.title)} ${arrow('right')}</h3>
      <div class="meta">${isCase ? caseMeta(w, i) : `${meta(w)}${w.date ? `<span>/</span> ${fmtDate(w.date)}` : ''}`}</div>
      <p>${escape(w.summary || '')}</p>
    </div>
  </a>`
}
function row(item, base = './') {
  return `<a class="row" href="${base}${entryPath(item)}">
    <span class="meta">${escape(item.category || topic(item) || '')}</span>
    <span>${escape(item.title)}</span>${arrow('right')}</a>`
}
const connected = (note, project) => String(note.related || '').split(/[,，]/).some(id => id.trim() === project.slug)
function related(item) {
  const isNote = item.type === 'notes'
  const entries = isNote ? projects.filter(w => connected(item, w)) : notes.filter(n => connected(n, item))
  if (!entries.length) return ''
  return `<aside><h2>${isNote ? '相关项目' : '相关思考'}</h2>${entries.map(entry => row(entry, '../../')).join('')}</aside>`
}
function readingShelf(t) {
  const group = notes.filter(n => topic(n) === t)
  const [lead, ...others] = group.filter(n => n !== journal).slice(0, 3)
  if (!lead) return ''
  return `<section class="shelf">
    <h3><a class="reading" href="?topic=${encodeURIComponent(t)}">${escape(t)} <span>${group.length} 篇</span>${arrow('right')}</a></h3>
    <p class="shelf-blurb">${escape(PATH_BLURB[t] || '')}先读这一篇：</p>
    <a class="pick" href="../${entryPath(lead)}"><h4>${headline(lead.title)}</h4><p>${escape(excerpt(lead))}</p></a>
    ${others.map(n => `<a class="more" href="../${entryPath(n)}">${escape(n.title)}${arrow('right')}</a>`).join('')}
  </section>`
}
function pipelineStages() {
  return cases.map((w, i) => {
    const stage = w.stage || w.category || CASE_STAGES[i] || ''
    return `<li><a href="../${entryPath(w)}"><span class="stage-no">${String(i + 1).padStart(2, '0')}</span><span class="stage-main"><span class="stage-name">${escape(stage)}</span>${w.stageLine ? `<span class="stage-line">${escape(w.stageLine)}</span>` : ''}</span><span class="stage-month">${escape(w.month || '')}</span></a></li>`
  }).join('')
}
function flowFigure(w) {
  if (!w.cover) return ''
  const alt = w.coverAlt || w.title
  return `<figure class="flow"><img src="${escape(asset(w.cover, '../../'))}" alt="${escape(alt)}"></figure>`
}

const casesPage = `
  <section id="cases">
    <div class="section-title"><h1>${feature} · 一条管线</h1><span class="meta">${escape(profile.period)}</span></div>
    <p class="overview">${escape(profile.overview)}</p>
    <ol class="pipeline" data-pipeline>${pipelineStages()}</ol>
    ${journal ? `<a class="journal" href="../${entryPath(journal)}">
      <div><div class="meta">${escape(journal.category)} &nbsp; / &nbsp; ${duration(journal)}</div>
        <h3><span>${headline(journal.title)}</span></h3></div>
      <p>${escape(excerpt(journal))}</p>${arrow('right')}</a>` : ''}
    <div class="gallery">${cases.map(card).join('')}</div>
  </section>
  <script src="../assets/pipeline.js" defer></script>`

const worksPage = `
  <section id="work">
    <h1>个人作品<sup>${String(works.length).padStart(2, '0')}</sup></h1>
    <div class="gallery">${works.map(card).join('\n') || '<p class="empty">新的作品正在准备中。</p>'}</div>
  </section>`

const aboutPage = `
  <section id="about">
    <h1>关于我</h1>
    <div>
      ${profile.positioning ? `<p class="about-positioning">${escape(profile.positioning)}</p>` : ''}
      ${prose(profile.body, '../')}
      <p class="about-links">${contact}${github}</p>
      <dl class="facts">
        <dt>现在做什么</dt><dd>在 SP1 做人才数据系统与 AI 初筛评测；业余自学统计。</dd>
        <dt>做过什么</dt><dd>渠道看板、身份合并、初筛评测、去重寻访、预约同步、官网检索原型，以及四个个人小工具。</dd>
        <dt>链接</dt><dd>${github ? `<a href="${escape(profile.github)}" target="_blank" rel="noopener noreferrer">GitHub：${escape(profile.github)}</a>` : '（暂无）'}${contactHref ? ` · <a href="${escape(contactHref)}">联系我：${escape(String(profile.contact).replace(/^mailto:/, ''))}</a>` : ''}</dd>
      </dl>
    </div>
  </section>`

rmSync('dist', { recursive: true, force: true })
cpSync('assets', 'dist/assets', { recursive: true })
if (existsSync('uploads')) cpSync('uploads', 'dist/uploads', { recursive: true })
// Keep the 3D home independent of the content templates and CMS uploads.
cpSync('docs/index.html', 'dist/index.html')
for (const dir of ['vendor', 'assets']) cpSync('docs/' + dir, 'dist/' + dir, { recursive: true })

function sectionPage(path, title, description, content, extraHead = '') {
  mkdirSync('dist/' + path, { recursive: true })
  writeFileSync('dist/' + path + 'index.html', layout(title + ' — ' + name, description, '../', content, path, undefined, extraHead))
}
sectionPage('cases/', feature, profile.overview, casesPage)
sectionPage('works/', '个人作品', works.map(w => w.title).join('、'), worksPage)
sectionPage('about/', '关于我', profile.intro, aboutPage, personJsonLd())

const archive = `<section class="archive">
  <div class="section-title"><h1>思考<sup aria-live="polite">${notes.length}</sup></h1>
    <label class="lookup" hidden><svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
      <input type="search" placeholder="搜索标题和正文" aria-label="搜索标题和正文"></label>
  </div>
  <p class="archive-intro">按三条路径读：${paths.map(t => `<a href="?topic=${encodeURIComponent(t)}">${escape(t)}</a>`).join('、')}。无脚本时下面是全部分类后的列表。</p>
  <details class="recommendations">
    <summary>每条路径先读哪一篇？</summary>
    <div class="shelves">${paths.map(readingShelf).join('')}</div>
  </details>
  <div class="library">
    <div class="filters" role="group" aria-label="按路径筛选" hidden>
      ${['', ...paths, ...notes.filter(n => !paths.includes(topic(n))).map(topic).filter((v, i, a) => a.indexOf(v) === i)]
        .map(t => `<button data-filter="${escape(t)}" aria-pressed="false">${escape(t || '全部')}<small>${t ? notes.filter(n => topic(n) === t).length : notes.length}</small></button>`).join('')}
    </div>
    <div class="results">
      ${notes.map(n => `<a class="entry" href="../${entryPath(n)}" data-topic="${escape(topic(n))}">
        <div class="meta">${escape(topic(n))} <span>/</span> ${escape(n.category || '')} · ${fmtDate(n.date)} · ${duration(n)}</div>
        <h2><span>${headline(n.title)}</span> ${arrow('right')}</h2><p>${escape(excerpt(n))}</p>
      </a>`).join('')}
      <p class="empty" hidden>没有匹配的笔记。<button>清空筛选</button></p>
    </div>
  </div>
  <script src="../assets/archive.js" defer></script>
</section>`
sectionPage('notes/', '思考', '按数据与口径、AI 与协作、写与学三条路径读我的笔记。', archive)
// 搜索索引：首次输入关键词时由 archive.js 按需 fetch；正文不进归档页 HTML。
writeFileSync('dist/notes/search-index.json', JSON.stringify(notes.map(n => ({
  slug: n.slug, title: n.title, topic: topic(n), text: plaintext(n),
}))))

function detail(w) {
  const isNote = w.type === 'notes'
  const isCase = w.type === 'cases'
  const siblings = isNote ? notes.filter(note => topic(note) === topic(w)) : isCase ? cases : works
  const index = siblings.indexOf(w)
  const next = siblings[index + 1]
  const backHref = `../../${w.type}/`
  const backLabel = isNote ? '全部思考' : isCase ? feature : '个人作品'
  const end = isCase || !notes.length ? 'works/' : 'notes/'
  const endLabel = end === 'notes/' ? '浏览全部思考' : '看个人作品'
  const kind = isNote ? 'note' : isCase ? 'study' : 'work'
  const heading = isCase ? caseMeta(w, index) :
    isNote ? `${escape(topic(w))} &nbsp; / &nbsp; ${escape(w.category || '')} · ${fmtDate(w.date)}` : `${meta(w)}${w.date ? ` <span>/</span> ${fmtDate(w.date)}` : ''}`
  const image = !isCase && w.cover ? `<img class="detail" src="${escape(asset(w.cover, '../../'))}" alt="${escape(w.coverAlt || w.title + '截图')}">` : ''
  const intro = `<div class="intro">
    <div class="meta">${heading}${isNote ? ' · ' + duration(w) : ''}</div>
    <h1>${headline(w.title)}</h1>
    ${w.summary ? `<p class="question">${escape(w.summary)}</p>` : ''}
    ${w.outcome ? `<p class="outcome">${escape(w.outcome)}</p>` : ''}
    ${w.status ? `<div class="status">${escape(w.status)}</div>` : ''}
    ${external(escape(w.linkLabel || '打开项目'), w.link)}
  </div>`
  const nextLink = next
    ? `<a class="next" href="../../${entryPath(next)}">下一页 · ${escape(next.title)} ${arrow('right')}</a>`
    : `<a class="next" href="../../${end}">${endLabel} ${arrow('right')}</a>`
  return `<article class="${kind}">
    <a class="back" href="${backHref}">${arrow('left')} ${backLabel}</a>
    <div class="lead${image ? ' illustrated' : ''}">${intro}${image}</div>
    <div class="reading-column">
    ${isCase ? flowFigure(w) : ''}
    ${DEMOS.has(w.demo) ? `<div data-demo="${w.demo}"></div><script type="module" src="../../assets/demos.js"></script>` : ''}
    ${prose(w.body || escape(w.summary || ''), '../../')}
    ${isCase && w.evidence ? `<section class="evidence"><h2>证据与下一步</h2><p>${escape(w.evidence)}</p></section>` : ''}
    ${related(w)}
    ${nextLink}
    </div>
    <script type="module" src="../../assets/reader.js"></script>
  </article>`
}
for (const w of [...projects, ...notes]) {
  const path = `dist/${w.type}/${w.slug}`
  mkdirSync(path, { recursive: true })
  const og = w.type === 'cases' && w.cover && String(w.cover).toLowerCase().endsWith('.svg') ? `${siteURL}assets/og/${w.slug}.png`
    : w.cover && !String(w.cover).toLowerCase().endsWith('.svg') ? siteURL + asset(w.cover, '') : `${siteURL}assets/knot.webp`
  writeFileSync(path + '/index.html', layout(escape(w.title) + ' — ' + name, excerpt(w), '../../', detail(w), entryPath(w), og, articleJsonLd(w, entryPath(w), og)))
}
const lastmod = w => String(w.date || '')
const locs = [{ p: '', lm: notes.concat(cases, works).map(lastmod).filter(Boolean).sort().at(-1) || '' },
  { p: 'about/' },
  ...Object.entries({ cases, works, notes }).map(([type, items]) => ({
    p: type + '/', lm: items.map(lastmod).filter(Boolean).sort().at(-1)
  })),
  ...[...projects, ...notes].map(w => ({ p: entryPath(w), lm: lastmod(w) }))]
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locs.map(({ p, lm }) => `  <url><loc>${siteURL}${p}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ''}</url>`).join('\n')}
</urlset>\n`)
console.log(`已生成首页、${cases.length} 篇案例、${works.length} 个作品页和 ${notes.length} 篇思考`)
