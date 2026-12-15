// Check the emitted pages, including links added by the templates rather than Markdown.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'

const origin = 'https://ste1venn.github.io'
const read = path => readFileSync('dist/' + path, 'utf8')
const files = readdirSync('dist', { recursive: true }).map(path => path.replaceAll('\\', '/'))
const pages = new Map(files.filter(path => /(^|\/)index\.html$/.test(path))
  .map(path => [origin + '/' + path.slice(0, -10), read(path)]))
const locations = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1])
assert.deepEqual(locations.sort(), [...pages.keys()].sort(), 'sitemap 与生成页面不一致')

let references = 0
function check(href, page) {
  const url = new URL(href, page)
  // StatPick is deployed separately under the same GitHub Pages domain.
  if (url.origin !== origin || url.pathname.startsWith('/statpick/')) return
  const key = origin + url.pathname
  if (pages.has(key)) {
    if (url.hash) assert(pages.get(key).includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `${page} → ${href}`)
  } else {
    const file = statSync('dist' + decodeURIComponent(url.pathname), { throwIfNoEntry: false })
    assert(file?.isFile() && file.size, `${page} → ${href}`)
  }
  references++
}
for (const [page, html] of pages) {
  assert(html.includes(`<link rel="canonical" href="${page}">`), `canonical: ${page}`)
  assert(html.includes(`<meta property="og:url" content="${page}">`), `og:url: ${page}`)
  const image = html.match(/<meta property="og:image" content="([^"]+)">/)?.[1]
  assert(image, `og:image: ${page}`)
  check(image, page)
  for (const [, href] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) check(href, page)
}
for (const path of ['assets/paper.png', 'assets/model.glb', 'vendor/three.module.min.js',
  'vendor/loaders/GLTFLoader.js', 'vendor/utils/BufferGeometryUtils.js', 'notes/search-index.json']) {
  check(path, origin)
}
console.log(`产物校验通过：${pages.size} 个页面，${references} 个站内引用，canonical、OpenGraph 与 sitemap 一致`)
