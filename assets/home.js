const hero = document.querySelector('.hero')
const dock = document.querySelector('.home-dock')
const links = [...dock.querySelectorAll('a:not([href="#top"])')]
const sections = links.map(link => document.querySelector(link.hash))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let active = -1
function highlight() {
  if (dock.inert) return
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  const index = bottom ? links.length - 1 : Math.max(0,
    sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .32))
  if (index === active) return
  links[active]?.removeAttribute('aria-current')
  links[index].setAttribute('aria-current', 'location')
  active = index
}
addEventListener('scroll', highlight, { passive: true })
addEventListener('resize', highlight)

const canvas = document.getElementById('gl')
const poster = document.getElementById('poster')
const hint = hero.querySelector('figcaption')
let visible = false
let renderFrame
let frame = 0
function schedule() {
  if (visible && renderFrame && !frame) frame = requestAnimationFrame(renderFrame)
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  dock.inert = visible
  highlight()
  if (visible) schedule()
  else {
    cancelAnimationFrame(frame)
    frame = 0
  }
}, { rootMargin: '-1px 0px 0px' }).observe(hero)

function fallback() {
  cancelAnimationFrame(frame)
  renderFrame = null
  canvas.hidden = hint.hidden = true
  poster.hidden = false
  canvas.dataset.scene = 'poster'
}
async function start() {
  const [THREE, { GLTFLoader }] = await Promise.all([
    import('three'), import('/vendor/loaders/GLTFLoader.js')
  ])
  const { scene: model } = await new GLTFLoader().loadAsync('/assets/model.glb')
  if (!model.getObjectByName('Doudou')) throw Error('Missing dog')
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setClearColor(0, 0)
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 40)
  camera.position.z = 12
  const scene = new THREE.Scene()
  const root = new THREE.Group()
  scene.add(root)
  root.add(model)
  // Frame the same world coordinates as the Blender poster.
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas.parentElement
    const scale = Math.min(width / 6.3, height / 4.61)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    camera.left = .046 - width / (2 * scale)
    camera.right = .046 + width / (2 * scale)
    camera.top = .16 + height / (2 * scale)
    camera.bottom = .16 - height / (2 * scale)
    camera.updateProjectionMatrix()
    schedule()
  }
  const pointer = new THREE.Vector2()
  let tx = 0, ty = 0, px = 0, py = 0, dragging = false
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return
    dragging = true
    px = e.clientX
    py = e.clientY
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('lostpointercapture', () => { dragging = false })
  canvas.addEventListener('pointermove', e => {
    if (!e.isPrimary) return
    if (dragging) {
      ty += (e.clientX - px) * .006
      tx = THREE.MathUtils.clamp(tx + (e.clientY - py) * .005, -1.3, 1.3)
      px = e.clientX
      py = e.clientY
      schedule()
    } else if (!reduced.matches && e.pointerType === 'mouse') {
      pointer.set(e.offsetX / canvas.clientWidth - .5, e.offsetY / canvas.clientHeight - .5)
    }
  })
  let phase = 0, last = 0
  renderFrame = now => {
    frame = 0
    const dt = Math.min((now - last) / 1000, .1)
    last = now
    if (!dragging && !reduced.matches) phase += dt
    const damp = THREE.MathUtils.damp
    root.rotation.x = reduced.matches ? tx : damp(root.rotation.x, tx + Math.sin(phase * .53) * .025 + pointer.y * .094, 7, dt)
    root.rotation.y = reduced.matches ? ty : damp(root.rotation.y, ty + Math.sin(phase * .52) * .104 + pointer.x * .148, 7, dt)
    const breath = Math.sin(phase * 1.9)
    root.position.y = .014 * breath
    root.scale.y = 1 + .011 * breath
    renderer.render(scene, camera)
    if (canvas.hidden) {
      canvas.hidden = hint.hidden = false
      poster.hidden = true
      canvas.dataset.scene = 'blender'
    }
    if (!reduced.matches) schedule()
  }
  canvas.addEventListener('webglcontextlost', fallback, { once: true })
  reduced.addEventListener('change', schedule)
  resize()
  new ResizeObserver(resize).observe(canvas.parentElement)
}
start().catch(fallback)
