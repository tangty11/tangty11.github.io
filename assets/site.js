const root = document.documentElement
const pick = selector => document.querySelector(selector)
const theme = pick('#theme')
const language = pick('#language')
const motion = pick('#motion')
const viewer = pick('dialog')
const players = viewer.querySelector('.demo-videos')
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

// Every video has its own MP4 link and loop, even when two rows share one preview.
const visible = new Set()
function syncPreview(preview) {
  const canPlay = visible.has(preview) && !root.classList.contains('paused') && !document.hidden && !viewer.open
  for (const video of preview.querySelectorAll('video')) {
    if (!canPlay) {
      video.pause()
      continue
    }
    if (!video.hasAttribute('src')) video.src = video.closest('a').href
    video.muted = true
    video.play().catch(() => {}) // Browsers can restrict autoplay in low-power mode.
  }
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

previews.forEach(preview => {
  preview.addEventListener('click', event => {
    if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    pick('#demo-title').textContent = preview.dataset.name
    const caption = preview.closest('article').querySelector('template').content.cloneNode(true)
    pick('#demo-caption').replaceChildren(caption)
    const clips = preview.querySelectorAll('video')
    players.classList.toggle('paired', clips.length > 1)
    for (const clip of clips) {
      const link = clip.closest('a')
      const player = document.createElement('video')
      player.controls = player.muted = player.playsInline = player.loop = true
      player.poster = clip.poster
      player.src = link.href
      player.setAttribute('aria-label', link.querySelector('.sr-only').innerText.trim())
      players.append(player)
    }
    viewer.showModal()
    syncAll()
    clearPetals()
    for (const player of players.children) player.play().catch(() => {})
  })
})
pick('#close').addEventListener('click', () => viewer.close())
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close()
})
viewer.addEventListener('close', () => {
  for (const player of players.children) {
    player.pause()
    player.removeAttribute('src')
    player.load()
  }
  players.replaceChildren()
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
