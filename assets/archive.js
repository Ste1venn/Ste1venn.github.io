// 归档搜索：正文索引按需加载（首次输入关键词时 fetch notes/search-index.json）。
// 无脚本时全列表；有脚本但未键入时只做路径筛选，不下载正文。
const input = document.querySelector('.lookup input')
const filters = [...document.querySelectorAll('[data-filter]')]
const entries = [...document.querySelectorAll('.entry')]
const empty = document.querySelector('.results .empty')
const normalize = s => s.normalize('NFKC').toLowerCase()
const params = new URLSearchParams(location.search)
let topic = params.get('topic') || ''
if (!filters.some(el => el.dataset.filter === topic)) topic = ''
input.value = params.get('q') || ''
let indexPromise = null
let indexBySlug = new Map()

function loadIndex() {
  if (!indexPromise) {
    indexPromise = fetch('search-index.json')
      .then(r => r.ok ? r.json() : [])
      .then(list => { indexBySlug = new Map((list || []).map(x => [x.slug, normalize(x.title + ' ' + (x.text || ''))])); return indexBySlug })
      .catch(() => new Map())
  }
  return indexPromise
}
function applyFilter(words) {
  let count = 0
  for (const el of filters) el.setAttribute('aria-pressed', String(el.dataset.filter === topic))
  entries.forEach(el => {
    const slug = el.getAttribute('href').split('/').filter(Boolean).pop()
    const hay = indexBySlug.get(slug) || normalize(el.textContent)
    el.hidden = Boolean(topic && el.dataset.topic !== topic) || !words.every(w => hay.includes(w))
    if (!el.hidden) count++
  })
  empty.hidden = count > 0
  document.querySelector('.archive sup').textContent = count
  const url = new URL(location.href)
  for (const [key, value] of [['topic', topic], ['q', input.value.trim()]]) {
    if (value) url.searchParams.set(key, value); else url.searchParams.delete(key)
  }
  if (url.href !== location.href) history.replaceState(null, '', url)
}
async function filter() {
  const q = input.value.trim()
  const words = normalize(q).split(/\s+/).filter(Boolean)
  if (words.length) await loadIndex()
  applyFilter(words)
}
input.addEventListener('input', () => { filter() })
for (const button of filters) button.onclick = () => {
  topic = button.dataset.filter
  filter()
  if (document.querySelector('.library').getBoundingClientRect().top < 0) window.scrollTo(0, 0)
}
empty.querySelector('button').onclick = () => { input.value = ''; topic = ''; filter(); input.focus() }
document.querySelector('.filters').hidden = false
document.querySelector('.lookup').hidden = false
filter()
