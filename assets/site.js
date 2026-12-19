const root = document.documentElement
const pick = selector => document.querySelector(selector)
const theme = pick('#theme')
const language = pick('#language')
const motion = pick('#motion')
const viewer = pick('dialog')
const player = viewer.querySelector('video')
const previews = [...document.querySelectorAll('.preview')]
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const finePointer = matchMedia('(hover: hover) and (pointer: fine)')

function save(key, value) {
  try { localStorage.setItem('yuhan-' + key, value) } catch {}
}

pick('#year').textContent = new Date().getFullYear()
pick('.tools').hidden = false
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  save('theme', root.dataset.theme)
})
language.addEventListener('click', () => {
  root.lang = root.lang === 'en' ? 'zh-CN' : 'en'
  save('language', root.lang)
  highlightSection()
})

// Mark the section just below the sticky header, even on short pages.
const links = [...document.querySelectorAll('.nav-links a')]
const sections = links.map(link => pick(link.hash))
function highlightSection() {
  const marker = pick('header').offsetHeight + 75
  const bottom = scrollY + innerHeight >= root.scrollHeight - 2
  let current = 0
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= marker || bottom) current = i
  })
  links.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
addEventListener('scroll', highlightSection, { passive: true })
addEventListener('resize', highlightSection)
highlightSection()

// A poster and an ordinary MP4 link are available without JavaScript.
const visible = new Set()
function syncPreview(link) {
  const video = link.querySelector('video')
  if (!visible.has(link) || root.classList.contains('paused') || document.hidden || viewer.open) {
    video.pause()
    return
  }
  if (!video.hasAttribute('src')) video.src = link.href
  video.muted = true
  video.play().catch(() => {}) // Browsers can restrict autoplay in low-power mode.
}
function syncAll() {
  previews.forEach(syncPreview)
}
function setMotion(paused) {
  root.classList.toggle('paused', paused)
  if (paused) clearPetals()
  syncAll()
}
let pauseRequested = false
try { pauseRequested = localStorage.getItem('yuhan-motion') === 'paused' } catch {}
setMotion(reducedMotion.matches || navigator.connection?.saveData || pauseRequested)
motion.hidden = false
motion.addEventListener('click', () => {
  pauseRequested = !root.classList.contains('paused')
  setMotion(pauseRequested)
  save('motion', pauseRequested ? 'paused' : 'playing')
})
reducedMotion.addEventListener('change', () => setMotion(reducedMotion.matches || pauseRequested))
document.addEventListener('visibilitychange', syncAll)

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) visible.add(target)
      else visible.delete(target)
      syncPreview(target)
    }
  })
  previews.forEach(link => observer.observe(link))
} else {
  previews.forEach(link => visible.add(link))
  syncAll()
}

previews.forEach(link => {
  link.addEventListener('click', event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    pick('#demo-title').textContent = link.dataset.name
    const caption = link.closest('article').querySelector('template').content.cloneNode(true)
    pick('#demo-caption').replaceChildren(caption)
    player.poster = link.querySelector('video').poster
    player.src = link.href
    player.setAttribute('aria-label', link.dataset.name)
    viewer.showModal()
    syncAll()
    clearPetals()
    player.play().catch(() => {})
  })
})
pick('#close').addEventListener('click', () => viewer.close())
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close()
})
viewer.addEventListener('close', () => {
  player.pause()
  player.removeAttribute('src')
  player.load()
  syncAll()
})

// A short trail of tumbling petals. There is no animation loop while the mouse is still.
function clearPetals() {
  document.querySelectorAll('.trail').forEach(node => node.remove())
}
let lastX = 0
let lastY = 0
let lastTime = -100
addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !finePointer.matches || viewer.open ||
      root.classList.contains('paused') || event.buttons || !Element.prototype.animate) return
  const {clientX: x, clientY: y, timeStamp} = event
  if (timeStamp - lastTime < 72 || Math.hypot(x - lastX, y - lastY) < 27) return
  lastTime = timeStamp
  lastX = x
  lastY = y
  const petal = document.createElement('span')
  petal.className = 'petal trail'
  petal.setAttribute('aria-hidden', 'true')
  document.body.append(petal)
  const drift = Math.random() * 74 - 37
  const size = .5 + Math.random() * .48
  const angle = Math.random() * 180
  const frame = (dx, dy, turn, flip, opacity) => ({
    transform: 'translate3d(' + (x + dx) + 'px,' + (y + dy) + 'px,0) rotate(' +
      (angle + turn) + 'deg) rotateX(' + flip + 'deg) scale(' + size + ')',
    opacity
  })
  const animation = petal.animate([
    frame(-6, 4, 0, 10, .9), frame(10 + drift, 24, 58, 82, .87),
    frame(drift - 14, 59, 145, 160, .66), frame(drift * 1.7, 106, 226, 220, 0)
  ], {duration: 1020 + Math.random() * 450, easing: 'ease-out'})
  animation.onfinish = () => petal.remove()
}, {passive: true})
