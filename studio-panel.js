const pages = document.querySelector('#pages')
const panel = document.querySelector('dialog')

let opener, slot
function restore() {
  panel.querySelector('video')?.pause()
  if (slot) slot.replaceWith(panel.firstElementChild)
  slot = null
}
function fade() {
  panel.classList.toggle('more', panel.scrollHeight - panel.clientHeight - panel.scrollTop > 2)
}
panel.addEventListener('scroll', fade)
new ResizeObserver(fade).observe(panel)
panel.addEventListener('load', fade, true)
function openTopic(id) {
  if (!panel.open && !opener) opener = document.activeElement
  history.pushState(null, '', '#' + id)
  showTopic()
}
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]')
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey) return
  if (link.hash === '#pages' || link.hash === '#room') return
  event.preventDefault()
  if (pages.contains(link)) {
    document.getElementById(link.hash.slice(1))?.scrollIntoView()
    return
  }
  if (!panel.open) opener = link
  openTopic(link.hash.slice(1))
})

function showTopic() {
  const target = document.getElementById(location.hash.slice(1))
  const page = target?.closest('.page')
  if (page !== panel.firstElementChild || !page) {
    window.dispatchEvent(new CustomEvent('studio-focus', { detail: page?.id || '' }))
  }
  if (!page) {
    panel.close()
    restore()
    if (target === pages) pages.focus({ preventScroll: true })
    else opener?.focus({ preventScroll: true })
    opener = null
    window.scrollTo(0, 0)
    return
  }
  if (panel.firstElementChild !== page) {
    restore()
    slot = document.createComment(page.id)
    page.before(slot)
    panel.append(page)
    panel.setAttribute('aria-label', page.getAttribute('aria-label'))
    if (!panel.open) panel.showModal()
    page.querySelector('.bar a').focus({ preventScroll: true })
  }
  window.scrollTo(0, 0)
  panel.scrollTop = 0
  requestAnimationFrame(fade)
  if (target !== page) target.scrollIntoView()
}

function leave() {
  history.replaceState(null, '', location.pathname + location.search)
  showTopic()
}
panel.addEventListener('cancel', (event) => {
  event.preventDefault()
  leave()
})
panel.addEventListener('click', (event) => {
  if (event.defaultPrevented) return
  const bounds = panel.getBoundingClientRect()
  if (
    event.clientX < bounds.left ||
    event.clientY < bounds.top ||
    event.target.closest('a[href="#room"]')
  ) {
    event.preventDefault()
    leave()
  }
})
window.addEventListener('hashchange', showTopic)

// Use the reading order for both the camera tour and the plain page.
const tour = ['', ...Array.from(pages.querySelectorAll('.page:not(#directory)'), (page) => page.id)]
function step(direction) {
  const index = tour.indexOf(panel.firstElementChild?.id || '')
  if (index < 0) return
  const next = tour[index + direction]
  if (next === '') leave()
  else if (next) openTopic(next)
}
function overRoom(point) {
  if (!panel.open) return true
  const rect = panel.getBoundingClientRect()
  return point.clientX < rect.left || point.clientY < rect.top
}
function atEdge(direction) {
  return direction < 0
    ? panel.scrollTop <= 1
    : panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2
}
let lastWheel = -Infinity,
  lastStep = -Infinity,
  lastDirection = 0
window.addEventListener(
  'wheel',
  (event) => {
    if (
      location.hash === '#pages' ||
      event.ctrlKey ||
      Math.abs(event.deltaY) <= Math.abs(event.deltaX)
    )
      return
    const now = performance.now(),
      direction = Math.sign(event.deltaY)
    const fresh = now - lastWheel > 155 || direction !== lastDirection
    lastWheel = now
    lastDirection = direction
    const outside = overRoom(event)
    if (!outside && !atEdge(direction)) return
    event.preventDefault()
    if (fresh || (outside && now - lastStep > 750 && Math.abs(event.deltaY) > 8)) {
      lastStep = now
      step(direction)
    }
  },
  { passive: false },
)

let swipe
document.addEventListener(
  'touchstart',
  (event) => {
    swipe = null
    if (location.hash === '#pages' || event.touches.length !== 1) return
    const point = event.touches[0]
    swipe = {
      x: point.clientX,
      y: point.clientY,
      outside: overRoom(point),
      up: atEdge(-1),
      down: atEdge(1),
    }
  },
  { passive: true },
)
document.addEventListener(
  'touchmove',
  (event) => {
    if (event.touches.length > 1) swipe = null
    if (swipe?.outside && event.cancelable) event.preventDefault()
  },
  { passive: false },
)
document.addEventListener('touchcancel', () => (swipe = null))
document.addEventListener(
  'touchend',
  (event) => {
    if (!swipe) return
    const start = swipe,
      end = event.changedTouches[0]
    swipe = null
    const dy = start.y - end.clientY
    if (Math.abs(dy) < 55 || Math.abs(dy) <= Math.abs(end.clientX - start.x)) return
    if (start.outside || (dy > 0 ? start.down : start.up)) {
      if (event.cancelable) event.preventDefault()
      step(Math.sign(dy))
    }
  },
  { passive: false },
)
showTopic()
