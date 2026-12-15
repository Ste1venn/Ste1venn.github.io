// The article remains fully readable without JavaScript.
const headings = [...document.querySelectorAll('article .prose h2')]
const demo = document.querySelector('[data-demo]')
if (demo) headings.unshift(demo)

if (headings.length > 1) {
  const dock = document.createElement('div')
  dock.className = 'dock'
  dock.setAttribute('role','navigation')
  dock.setAttribute('aria-label','本文目录')
  const links = headings.map((heading,i) => {
    heading.id = 'section-' + (i+1)
    const link = document.createElement('a')
    link.href = '#' + heading.id
    link.textContent = heading === demo ? '互动示例' : heading.textContent
    dock.append(link)
    return link
  })
  document.querySelector('.reading-column').prepend(dock)
  let last = -1
  function highlight() {
    const active = Math.max(0, headings.findLastIndex(h => h.getBoundingClientRect().top <= innerHeight * .4))
    if (active === last) return
    if (last >= 0) links[last].removeAttribute('aria-current')
    links[active].setAttribute('aria-current','location')
    last = active
  }
  addEventListener('scroll',highlight,{passive:true})
  addEventListener('resize',highlight)
  highlight()
  if (location.hash.startsWith('#section-')) document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
