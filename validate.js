#!/usr/bin/env node
// 构建前校验：frontmatter 必填、slug 唯一（跨集合）、demo 白名单、cover/coverAlt 成对、related/journal 指向存在、本地链接不断、日期真实有效。
// 失败时退出码 1，workflow 在 npm run build 前执行本脚本。
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { parse } from 'yaml'

const errors = []
const fail = msg => errors.push(msg)
const DEMOS = new Set(['counts', 'orders', 'threshold', 'capacity'])
const PATHS = new Set(['数据与口径', 'AI 与协作', '写与学', '其他'])
const STAGES = new Set(['渠道看板', '身份合并', '初筛评测', '去重寻访', '预约同步', '官网检索'])
function readContent(path) {
  const file = readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
  const m = file.match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/)
  if (!m) { fail(`${path}: 缺少 frontmatter 分隔符`); return { body: '' } }
  try { const d = { ...parse(m[1]) }; if (d.date instanceof Date) d.date = d.date.toISOString().slice(0,10); return { ...d, body: m[2] } } catch (e) { fail(`${path}: YAML 解析失败 ${e.message}`); return { body: '' } }
}
for (const file of [
  'assets/home.js', 'assets/site.css', 'assets/mark.svg', 'docs/blender/build_scene.py', 'docs/assets/model.glb', 'docs/assets/hero-blender.png', 'docs/assets/paper.png',
  'docs/vendor/three.module.min.js', 'docs/vendor/loaders/GLTFLoader.js', 'docs/vendor/utils/BufferGeometryUtils.js',
]) {
  if (!existsSync(file)) fail(`首页缺少文件 ${file}`)
}
const seen = new Map()
function checkCollection(type, required) {
  const folder = `content/${type}`
  if (!existsSync(folder)) return []
  return readdirSync(folder).filter(f => f.endsWith('.md')).map(file => {
    const rel = `${folder}/${file}`, w = readContent(rel), slug = file.slice(0, -3)
    if (seen.has(slug)) fail(`${rel}: slug 与 ${seen.get(slug)} 冲突（cases/works/notes 必须互不重名）`)
    seen.set(slug, rel)
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) fail(`${rel}: 文件名「${slug}」应为小写字母、数字与连字符（如 my-project.md）`)
    if (w.draft) return { ...w, slug, type, rel }
    for (const k of required) if (w[k] === undefined || w[k] === '') fail(`${rel}: 缺少必填字段 ${k}`)
    const ds = String(w.date ?? '')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) fail(`${rel}: date 格式应为 YYYY-MM-DD`)
    else { const [y, m, d] = ds.split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1, d))
      if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) fail(`${rel}: date 不是真实日期 ${ds}`) }
    if (w.month !== undefined && (typeof w.month !== 'string' || !w.month.trim())) fail(`${rel}: month 应为非空字符串`)
    if (w.order !== undefined && (typeof w.order !== 'number' || !Number.isFinite(w.order))) fail(`${rel}: order 应为数字`)
    if (w.link !== undefined && w.link !== '' && !/^https?:\/\//i.test(String(w.link))) fail(`${rel}: link 应为 http(s) 链接`)
    if (w.demo && !DEMOS.has(w.demo)) fail(`${rel}: demo「${w.demo}」不在白名单 counts/orders/threshold/capacity`)
    if (w.cover) {
      if (!String(w.cover).startsWith('/uploads/')) fail(`${rel}: cover 必须以 /uploads/ 开头`)
      const p = String(w.cover).replace(/^\//, '')
      if (!existsSync(p)) fail(`${rel}: cover 文件不存在 ${w.cover}`)
    }
    if (type === 'cases' && w.stage && !STAGES.has(w.stage)) fail(`${rel}: stage「${w.stage}」不在六个管线阶段内`)
    if (type === 'notes' && w.topic && !PATHS.has(w.topic)) fail(`${rel}: topic「${w.topic}」不在三条路径内`)
    return { ...w, slug, type, rel }
  }).filter(w => !w.draft)
}
const works = checkCollection('works', ['title', 'date', 'summary'])
const notes = checkCollection('notes', ['title', 'date', 'summary'])
const cases = checkCollection('cases', ['title', 'date', 'summary', 'stage', 'stageLine', 'evidence'])
for (const c of cases) {
  if (c.cover && !c.coverAlt) fail(`${c.rel}: 有 cover 的案例必须填 coverAlt`)
  if (c.coverAlt && !c.cover) fail(`${c.rel}: 有 coverAlt 却没有 cover，请成对填写`)
  if (c.cover && String(c.cover).toLowerCase().endsWith('.svg') && !existsSync(`assets/og/${c.slug}.png`))
    fail(`${c.rel}: 缺少分享卡片光栅图 assets/og/${c.slug}.png（运行 npm run og 生成后提交）`)
}
for (const w of works) {
  if (w.cover && !w.coverAlt) fail(`${w.rel}: 有 cover 的作品必须填 coverAlt`)
  if (w.coverAlt && !w.cover) fail(`${w.rel}: 有 coverAlt 却没有 cover，请成对填写`)
}
const about = readContent('content/about.md')
for (const k of ['name', 'intro', 'positioning']) if (!about[k]) fail(`content/about.md: 缺少必填字段 ${k}`)
const slugs = new Set([...works, ...cases, ...notes].map(w => w.slug))
const projectSlugs = new Set([...works, ...cases].map(w => w.slug))
for (const n of notes) for (const r of String(n.related || '').split(/[,，]/).map(s => s.trim()).filter(Boolean))
  if (!projectSlugs.has(r)) fail(`${n.rel}: related「${r}」指向不存在的项目`)
if (about.journal && !notes.some(n => n.slug === String(about.journal).trim())) fail(`content/about.md: journal「${about.journal}」指向不存在的笔记`)
// 本地链接：正文里的站内相对链接必须指向存在页面（../、../../、./ 与 / 开头站内链接）
const linkRe = /\]\(([^)\s]+)\)/g
function checkLinks(item) {
  for (const m of String(item.body || '').matchAll(linkRe)) {
    const href = m[1]
    if (/^(https?:|mailto:|#)/i.test(href)) continue
    const clean = href.split('#')[0].split('?')[0]
    if (!clean || clean.startsWith('/uploads/')) continue
    const target = clean.replace(/^\.\.\//g, '').replace(/^\.\//g, '').replace(/\/$/, '')
    const seg = target.split('/').filter(Boolean)
    if (seg.length === 0) continue
    if (seg[0] === 'notes' && seg.length === 1) continue
    if (['cases', 'works', 'notes'].includes(seg[0]) && seg[1] && !slugs.has(decodeURIComponent(seg[1]))) {
      fail(`${item.rel}: 本地链接断裂 ${href}`)
    }
  }
}
;[...works, ...notes, ...cases].forEach(checkLinks)
if (errors.length) {
  console.error('校验失败：')
  for (const e of errors) console.error(' - ' + e)
  process.exit(1)
}
console.log(`校验通过：${cases.length} 案例、${works.length} 作品、${notes.length} 笔记`)
