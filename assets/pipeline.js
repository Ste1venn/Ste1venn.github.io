// One progress line follows the reader, horizontally on wide screens and vertically on narrow ones.
const list = document.querySelector('[data-pipeline]')
if (list && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const tick = () => {
    const { top, height } = list.getBoundingClientRect()
    const fraction = (innerHeight * .78 - top) / height
    list.style.setProperty('--progress', Math.min(1, Math.max(0, fraction)))
  }
  addEventListener('scroll', tick, { passive: true })
  addEventListener('resize', tick)
  tick()
}
