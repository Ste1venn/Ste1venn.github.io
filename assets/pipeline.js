// 首页管线线随滚动生长（签名元素）。prefers-reduced-motion 时 CSS 直接给完整线，这里不执行动画。
const list = document.querySelector('[data-pipeline]')
if (list && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const progress = document.createElement('div')
  progress.className = 'pipeline-progress'
  progress.setAttribute('aria-hidden', 'true')
  list.prepend(progress)
  const tick = () => {
    const r = list.getBoundingClientRect()
    const total = r.height - innerHeight * 0.35
    const done = Math.min(Math.max(-r.top + innerHeight * 0.35, 0), Math.max(total, 0))
    progress.style.height = total > 0 ? `${(done / total) * 100}%` : '100%'
  }
  addEventListener('scroll', tick, { passive: true })
  addEventListener('resize', tick)
  tick()
}
