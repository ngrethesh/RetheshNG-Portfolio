import './site.css'
import './pages.css'
import * as T from 'three'
import Lenis from 'lenis'
import { portrait, flatPortrait, onHelmet, portraitLayers } from './portrait.js'
import { network } from './vault.js'
import { space } from './space.js'
import { doors, portal, showPage } from './content.js'

const $ = (s) => document.querySelector(s)
const clamp = (n) => Math.max(0, Math.min(1, n))
const ease = (n) => n * n * (3 - 2 * n)
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const sections = ['home', 'vault', 'about'].map((id) => $('#' + id))
const nav = sections.map((section) => $(`nav a[href="#${section.id}"]`))
const world = $('#world')
const background = $('#space')
const drawSpace = space(background)
const hint = $('.hint')
const dialog = $('#detail')
dialog.prepend($('header').cloneNode(true))
const touch = matchMedia('(hover:none)').matches
const lenis = new Lenis({
  virtualScroll: ({ event }) => event.type !== 'wheel',
  overscroll: false,
})
const state = {
  time: 0,
  dt: 0,
  mx: 0,
  my: 0,
  px: 0,
  py: 0,
  hit: false,
  full: false,
  selected: 1,
  slide: 1,
  travel: 0,
  open: 0,
  intro: 0,
  page: 0,
  burst: 0,
  exit: 0,
  away: 0,
}
let layout,
  active = 0,
  animating = false,
  targetX = 0,
  targetY = 0,
  inside = false
let snapTimer,
  automated = false,
  touching = false
let renderer, hero, globe, flat, alignedPortrait

function reveal(value) {
  state.full = value
  hint.setAttribute('aria-pressed', String(value))
  hint.setAttribute(
    'aria-label',
    value ? 'Restore helmet' : 'Reveal Rethesh’s portrait',
  )
  $('.hint span').textContent = value
    ? 'Restore helmet'
    : (touch ? 'Tap' : 'Hover') + ' to reveal'
}
reveal(false)
hint.onclick = () => reveal(!state.full)
function move(e) {
  const { w, h, scale, top } = layout
  targetX = (e.clientX / w) * 2 - 1
  targetY = (e.clientY / h) * 2 - 1
  state.px = (e.clientX - w / 2) / scale + 768
  state.py = (e.clientY - top) / scale
  inside = onHelmet(state.px, state.py)
  state.hit = inside && active === 0 && !e.target.closest('a,button')
}
window.addEventListener('pointermove', move)
window.addEventListener('pointerdown', (e) => {
  move(e)
  if (e.pointerType === 'touch') touching = true
})
function leave() {
  state.hit = inside = false
  targetX = targetY = 0
}
document.documentElement.addEventListener('pointerleave', leave)
window.addEventListener('blur', leave)
window.addEventListener('pointercancel', () => {
  touching = false
  leave()
})
window.addEventListener('pointerup', (e) => {
  touching = false
  if (e.pointerType === 'touch') leave()
})
window.addEventListener('click', (e) => {
  if (e.target.closest('a,button') || active !== 0) return
  move(e)
  if (inside && e.pointerType === 'touch') {
    reveal(!state.full)
    leave()
  }
})

const doorButtons = doors.map((door, i) => {
  const button = document.createElement('button')
  button.className = 'door'
  button.innerHTML = portal(door)
  button.onclick = () => enter(i)
  $('.doors').append(button)
  return button
})
function setDoors() {
  const { mobile } = layout
  doorButtons.forEach((button, i) => {
    button.hidden = mobile && i !== state.slide
  })
  $('.doors-nav span').textContent = 'Door 0' + (state.slide + 1) + ' / 03'
}
function slide(d) {
  if (animating) return
  state.slide = (state.slide + d + 3) % 3
  setDoors()
}
$('.doors-nav button').onclick = () => slide(-1)
$('.doors-nav button:last-child').onclick = () => slide(1)
let sx, sy
window.addEventListener(
  'touchstart',
  (e) => {
    sx = e.touches[0].clientX
    sy = e.touches[0].clientY
  },
  { passive: true },
)
window.addEventListener('touchend', (e) => {
  const t = e.changedTouches[0]
  if (
    active === 1 &&
    layout.mobile &&
    !dialog.open &&
    Math.abs(t.clientX - sx) > 60 &&
    Math.abs(t.clientY - sy) < 44
  )
    slide(t.clientX < sx ? 1 : -1)
  touching = false
  scheduleSnap()
})
let doorStart = 0
function enter(i) {
  if (animating || dialog.open || active !== 1) return
  lenis.scrollTo(layout.h, { immediate: true, force: true })
  lenis.stop()
  clearTimeout(snapTimer)
  animating = true
  state.selected = i
  showPage(dialog, doors[i][3])
  doorStart = performance.now()
}
function back() {
  if (!animating) return
  animating = false
  dialog.close()
  state.travel = state.open = 0
  lenis.start()
  automated = false
  if (active === 1)
    doorButtons[layout.mobile ? state.slide : state.selected].focus({
      preventScroll: true,
    })
}
$('.back').onclick = () => {
  back()
  if (active !== 1) go(1)
}
dialog.oncancel = (e) => {
  e.preventDefault()
  back()
}
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) back()
})

function go(i, automatic = false) {
  if (animating || i < 0 || i > 2) return
  clearTimeout(snapTimer)
  automated = true
  lenis.scrollTo(i * layout.h, {
    duration: automatic ? 0.55 : 1.38,
    immediate: reduce.matches,
    force: true,
    easing: ease,
    onComplete: () => {
      automated = false
    },
  })
}
function scheduleSnap() {
  clearTimeout(snapTimer)
  if (automated || animating) return
  snapTimer = setTimeout(() => {
    if (touching || automated || animating) return
    const page = lenis.targetScroll / layout.h
    if (Math.abs(page - active) > 0.002) {
      const dest =
        Math.abs(page - active) > 0.12
          ? active + Math.sign(page - active)
          : active
      go(Math.max(0, Math.min(2, dest)), true)
    }
  }, 220)
}
let wheelDelta = 0,
  lastWheel = -1000
// One deliberate wheel gesture advances one scene. Native touch momentum stays intact.
window.addEventListener(
  'wheel',
  (e) => {
    if (animating || e.ctrlKey) return
    e.preventDefault()
    const now = performance.now()
    if (now - lastWheel > 180 || Math.sign(e.deltaY) !== Math.sign(wheelDelta))
      wheelDelta = 0
    lastWheel = now
    if (automated || Math.abs(wheelDelta) >= 38) return
    wheelDelta += e.deltaY * (e.deltaMode === 1 ? 16 : 1)
    if (Math.abs(wheelDelta) >= 38) go(active + Math.sign(wheelDelta))
  },
  { passive: false },
)
window.addEventListener('scroll', scheduleSnap, { passive: true })
function closeMenus() {
  document
    .querySelectorAll('.menu')
    .forEach((b) => b.setAttribute('aria-expanded', 'false'))
}
document.addEventListener('click', (e) => {
  const toggle = e.target.closest('.menu')
  if (toggle) {
    toggle.setAttribute(
      'aria-expanded',
      toggle.getAttribute('aria-expanded') !== 'true',
    )
    return
  }
  closeMenus()
  const link = e.target.closest('a[href^="#"]')
  if (!link) return
  e.preventDefault()
  const dest = link.hash.slice(1)
  const i = sections.findIndex((section) => section.id === dest)
  if (i !== -1) {
    back()
    go(i)
  } else {
    lenis.stop()
    clearTimeout(snapTimer)
    animating = true
    showPage(
      dialog,
      dest === 'projects' ? 'studio' : dest,
      dest === 'projects' ? 2 : 0,
    )
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    $('.back').focus({ preventScroll: true })
  }
})
$('#scroll').onclick = () => go((active + 1) % 3)
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.preventDefault()
    if ($('.menu[aria-expanded="true"]')) return closeMenus()
    back()
    reveal(false)
    return
  }
  if (animating || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === ' ' && e.target.closest('button,a')) return
  if (
    active === 1 &&
    layout.mobile &&
    ['ArrowLeft', 'ArrowRight'].includes(e.key)
  )
    slide(e.key === 'ArrowLeft' ? -1 : 1)
  const dest = {
    ArrowDown: active + 1,
    ArrowUp: active - 1,
    PageDown: active + 1,
    PageUp: active - 1,
    Home: 0,
    End: 2,
    ' ': active + (e.shiftKey ? -1 : 1),
  }[e.key]
  if (dest !== undefined) {
    e.preventDefault()
    go(dest)
  }
})

function resize() {
  const w = innerWidth,
    h = innerHeight,
    dpr = Math.min(devicePixelRatio, w < 800 ? 1.8 : 1.5)
  const mobile = (w <= 760 || w / h <= 0.8) && !(h <= 540 && w > h)
  const top = mobile ? h * 0.125 + w * 0.09 : h * 0.185
  const scale =
    (mobile
      ? Math.min((h * 0.59 - top) / 0.65, w * 1.65)
      : Math.min(h * 0.91, w * 0.71)) / 1024
  layout = { w, h, dpr, mobile, top, scale }
  document.body.classList.toggle('compact', mobile)
  $('main').style.height = 3 * h + 'px'
  background.width = w
  background.height = h
  if (renderer) {
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    hero.resize(layout)
  } else {
    world.width = w * dpr
    world.height = h * dpr
    flat?.scale(dpr, dpr)
  }
  setDoors()
  lenis.resize()
  if (!touching && !automated)
    lenis.scrollTo(active * h, { immediate: true, force: true })
}
resize()
window.addEventListener('resize', resize)
function activate(index) {
  if (index !== active) {
    leave()
    reveal(false)
  }
  active = index
  sections.forEach((section, i) => {
    section.inert = i !== active
    if (i === active) nav[i].setAttribute('aria-current', 'page')
    else nav[i].removeAttribute('aria-current')
  })
  $('footer').hidden = active !== 0
  document.body.dataset.scene = sections[index].id
  closeMenus()
  $('#scroll span').textContent = [
    'Scroll to explore',
    'Scroll for about',
    'Back to top',
  ][active]
  $('#scroll').setAttribute('aria-label', $('#scroll span').textContent)
  $('#scroll svg').style.transform = active === 2 ? 'rotate(180deg)' : ''
}
activate(0)
const helmet = new Image(),
  photo = new Image()
helmet.src = '/helmet.jpg'
photo.src = '/rethesh.jpg'

let start, last
function frame(now) {
  requestAnimationFrame(frame)
  lenis.raf(now)
  const s = state
  s.dt = Math.min((now - last) * 0.001, 0.05)
  last = now
  s.still = reduce.matches
  if (dialog.open) return
  const p = (s.page = clamp(scrollY / (2 * layout.h)) * 2)
  const index = Math.round(p)
  if (index !== active) activate(index)
  if (!s.still) s.time += s.dt
  if (animating) {
    const t = s.still ? 1 : (now - doorStart) / 1250
    s.open = ease(clamp(t * 1.55))
    s.travel = ease(clamp((t - 0.23) * 1.35))
    if (t >= 1) {
      dialog.showModal()
      dialog.scrollTop = 0
      return
    }
  }
  const elapsed = s.still ? 5 : (now - start) / 1000
  const intro = (s.intro = 1 - Math.pow(1 - clamp((elapsed - 0.24) / 2.15), 3))
  const aperture = ease(clamp((elapsed - 0.2) / 0.97))
  const away = (s.away = s.still ? 0 : Math.abs(p - index) * 2)
  s.burst = 1 - intro + Math.sin(away * Math.PI * 0.5) ** 3
  s.exit = index === 0 ? ease(away) : 0
  s.mx += ((s.still ? 0 : targetX) - s.mx) * s.dt * 4.7
  s.my += ((s.still ? 0 : targetY) - s.my) * s.dt * 4.7
  const visibility = 1 - ease(clamp(away * 1.55 - 0.55))
  const shutter = $('.shutter')
  shutter.style.setProperty('--open', aperture * 102 + '%')
  shutter.style.display = aperture === 1 ? 'none' : 'block'
  const name = $('.name-layer')
  name.style.opacity = index === 0 ? visibility * intro : 0
  name.style.transform = `translate(${-s.mx * 7}px,${-s.my * 5 - s.exit * 90}px) scale(${0.52 + 0.48 * intro + 0.38 * s.exit},${intro + 0.4 * s.exit})`
  sections.forEach((section, i) => {
    section.style.opacity =
      i === index
        ? (1 - ease(clamp(away * 1.6))) *
          ease(clamp((elapsed - 0.72) / 0.92)) *
          (1 - ease(clamp((s.travel - 0.28) * 1.5)))
        : 0
    section.style.transform = `translateY(${(1 - intro) * 70 + (i - p) * 110}px)`
  })
  if (index === 1) {
    const doorsBox = $('.doors')
    const zoom = s.travel
    const offset = layout.mobile ? 0 : (1 - s.selected) * 33.33
    doorsBox.style.transform = `perspective(1200px) translate3d(${offset * zoom}%,0,${zoom * 1030 - away * 450}px) rotateX(${away * 15}deg)`
    doorButtons.forEach((btn, i) => {
      btn.style.opacity = i === s.selected ? 1 : 1 - s.open
      btn.style.setProperty('--enter', i === s.selected ? s.open : 0)
    })
  }
  $('.landscape').style.opacity = index === 0 ? 0 : visibility
  $('.vignette').style.opacity = index === 0 ? 1 : 0
  world.style.opacity = index === 1 ? 0 : visibility * aperture
  background.style.opacity = index === 0 ? 1 : 0.32
  drawSpace(layout, s)
  if (renderer) {
    if (index === 0) hero.render(renderer, s)
    if (index === 2) globe(renderer, layout, s)
  } else {
    flat.clearRect(0, 0, layout.w, layout.h)
    if (index === 0) flatPortrait(flat, alignedPortrait, layout, s)
  }
}

async function boot() {
  scrollTo(0, 0)
  await Promise.all([helmet.decode(), photo.decode(), document.fonts.ready])
  alignedPortrait = portraitLayers(photo, helmet)
  const context = world.getContext('webgl2', { alpha: true, antialias: true })
  if (context) {
    renderer = new T.WebGLRenderer({
      canvas: world,
      context,
      alpha: true,
      antialias: true,
    })
    hero = portrait(alignedPortrait)
    globe = network()
  } else {
    flat = world.getContext('2d')
    document.body.classList.add('fallback')
  }
  resize()
  start = last = performance.now()
  document.body.classList.add('ready')
  requestAnimationFrame(frame)
}
boot()
