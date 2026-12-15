// 生成案例分享卡片光栅图：把每个案例的 SVG 封面渲染为 1200×630 PNG，
// 输出到 assets/og/<slug>.png 并随仓库提交。CI 不重新渲染，只校验文件存在
// （见 validate.js）；渲染依赖本机 Chrome，字体细节可能随系统略有差异，
// 但输出文件已入库，线上结果以入库文件为准。用 Chrome 是因为仓库零生产依赖、
// 无 SVG 光栅器。运行：npm run og（改完 uploads/*.svg 封面后执行并提交新 PNG）。
import { readFileSync, readdirSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

function findChrome() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser',
  ]
  for (const c of candidates) {
    try { execFileSync(c, ['--version'], { stdio: 'ignore' }); return c } catch { /* try next */ }
  }
  throw new Error('找不到 Chrome：请设置 CHROME_BIN 指向 Chrome 可执行文件后重试')
}

const chrome = findChrome()
mkdirSync('assets/og', { recursive: true })
const tmp = 'assets/og/.tmp-make-og'
mkdirSync(tmp, { recursive: true })
try {
  for (const file of readdirSync('content/cases').filter(f => f.endsWith('.md')).sort()) {
    const text = readFileSync(`content/cases/${file}`, 'utf8')
    const cover = text.match(/^cover:\s*["']?(\/\S+?)["']?\s*$/m)?.[1]
    if (!cover || !cover.toLowerCase().endsWith('.svg')) continue
    const slug = file.slice(0, -3)
    const svg = readFileSync(cover.replace(/^\//, ''), 'utf8')
    const html = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:1200px;height:630px;background:#f5f5f5}svg{width:1200px;height:630px;display:block}</style>${svg}`
    const htmlPath = `${tmp}/${slug}.html`
    const pngPath = `assets/og/${slug}.png`
    writeFileSync(htmlPath, html)
    execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1', '--window-size=1200,630',
      `--screenshot=${pngPath}`, new URL(`file://${process.cwd()}/${htmlPath}`).href],
      { stdio: 'ignore' })
    console.log(`assets/og/${slug}.png`)
  }
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
