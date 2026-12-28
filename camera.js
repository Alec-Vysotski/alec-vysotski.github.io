// A short scroll starts a timed print. Page scrolling always stays native.
const rig = document.querySelector('.rig')
const camera = rig.querySelector('.camera')
const slot = camera.querySelector('.slot')
const note = document.querySelector('.note')
const mount = document.querySelector('.mount')
const photo = mount.querySelector('figure')
const image = photo.querySelector('.photo')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const duration = 1200
let frame
let waiting = false

function phase(progress, start, end) {
  const t = Math.max(0, Math.min(1, (progress - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

function reset(ready) {
  cancelAnimationFrame(frame)
  waiting = ready
  document.body.classList.toggle('waiting', ready)
  for (const element of [rig, camera, photo, image]) element.removeAttribute('style')
  note.style.opacity = ready ? 1 : 0
}

function printProject() {
  const start = rig.getBoundingClientRect()
  const target = mount.getBoundingClientRect()
  const centerX = document.documentElement.clientWidth / 2
  const cameraX = start.left + start.width / 2
  const cameraY = start.top + scrollY + start.height / 2
  const photoX = target.left + target.width / 2
  const photoY = target.top + scrollY + target.height / 2
  const slotOffset =
    slot.offsetParent.offsetTop + slot.offsetTop + slot.offsetHeight / 2 - start.height / 2
  const printWidth = slot.offsetWidth * 0.97
  const began = performance.now()
  waiting = false

  function animate(now) {
    const t = (now - began) / duration
    if (t >= 1 || scrollY > photoY + target.height / 2) {
      reset(false)
      return
    }

    const turn = phase(t, 0, 0.34)
    const flash = phase(t, 0.34, 0.38) * (1 - phase(t, 0.38, 0.49))
    const eject = phase(t, 0.43, 0.76)
    const settle = phase(t, 0.76, 1)

    // Follow the viewport during the flip and flash, even on a fast swipe.
    // Shift up as the paper feeds down so the pair stays centered.
    const focus = turn * (1 - settle)
    const width = Math.min(centerX * 1.48, innerHeight * 0.47, 430)
    const zoom = width / start.width
    const scale = (printWidth * zoom) / target.width
    const printHeight = target.height * scale
    const centerY = scrollY + (innerHeight - printHeight * eject) / 2
    const dx = (centerX - cameraX) * focus
    const dy = (centerY - cameraY) * focus
    rig.style.setProperty('--focus', focus)
    camera.style.transform = `translate(${dx}px,${dy}px) rotate(${6 * (1 - focus)}deg)
      scale(${(1 + (zoom - 1) * focus) * (1 - 0.035 * flash)})
      perspective(90em) translateZ(-2em) rotateY(${360 * turn}deg)`
    camera.style.setProperty('--light', flash)
    note.style.opacity = 1 - turn

    // The bottom edge of the sheet emerges first. Keep the unprinted
    // portion clipped inside the camera until the top clears the slot.
    if (eject > 0) {
      document.body.classList.remove('waiting')
      const x = centerX - photoX
      const y = centerY + slotOffset * zoom + (eject - 0.5) * printHeight - photoY
      photo.style.transform = `translate(${x * (1 - settle)}px,${y * (1 - settle)}px)
        scale(${scale + (1 - scale) * settle}) rotate(${5 * settle}deg)`
      photo.style.clipPath = eject === 1 ? 'none' : `inset(${100 * (1 - eject)}% -15% -15%)`
      image.style.opacity = phase(t, 0.46, 0.82)
    }
    frame = requestAnimationFrame(animate)
  }
  frame = requestAnimationFrame(animate)
}

function onScroll() {
  if (reduced.matches) return
  if (scrollY < 6 && !waiting) {
    reset(true)
  } else if (waiting && scrollY >= 32) {
    const rect = rig.getBoundingClientRect()
    if (rect.bottom < 0) reset(false)
    else if (rect.top < innerHeight * 0.72) printProject()
  }
}

function configure() {
  document.body.classList.toggle('motion', !reduced.matches)
  reset(!reduced.matches && scrollY < 32)
}

configure()
reduced.addEventListener('change', configure)
window.addEventListener('scroll', onScroll, { passive: true })
window.addEventListener('pageshow', configure)
// Mobile browsers resize the viewport as their address bar slides away.
// Only a width change invalidates the measured horizontal positions.
let viewportWidth = innerWidth
window.addEventListener('resize', () => {
  if (innerWidth !== viewportWidth) {
    viewportWidth = innerWidth
    configure()
  } else if (waiting) onScroll()
})

// Short bursts of punctuation. Limit both the rate and the distance
// between bursts so resting the mouse never builds up a cloud of symbols.
const symbols = ['!', '?', '.']
const colors = ['#ed5028', '#252521', '#387491', '#d48c13']
let lastX = 0,
  lastY = 0,
  lastTime = 0

window.addEventListener('pointermove', (event) => {
  if (reduced.matches || event.pointerType !== 'mouse') return
  const { clientX: x, clientY: y, timeStamp } = event
  if (timeStamp - lastTime < 38 || Math.hypot(x - lastX, y - lastY) < 12) return
  lastTime = timeStamp
  lastX = x
  lastY = y

  for (let i = 0; i < 2; i++) {
    const mark = document.createElement('span')
    mark.className = 'symbol'
    mark.setAttribute('aria-hidden', 'true')
    mark.textContent = symbols[Math.floor(Math.random() * symbols.length)]
    mark.style.color = colors[Math.floor(Math.random() * colors.length)]
    mark.style.fontSize = 15 + Math.random() * 13 + 'px'
    mark.style.left = x + 'px'
    mark.style.top = y + 'px'
    document.body.append(mark)

    const dx = (i ? 1 : -1) * (12 + Math.random() * 44)
    const dy = 24 + Math.random() * 56
    const spin = Math.random() * 110 - 55
    const burst = mark.animate(
      [
        { transform: 'translate(-50%, -50%) scale(.4)', opacity: 0.9 },
        {
          transform: `translate(${dx * 0.6}px,${-dy}px) rotate(${spin * 0.6}deg)`,
          opacity: 0.85,
          offset: 0.45,
        },
        { transform: `translate(${dx}px,${35 - dy}px) rotate(${spin}deg) scale(.65)`, opacity: 0 },
      ],
      { duration: 500 + Math.random() * 230, easing: 'ease-out' },
    )
    burst.onfinish = () => mark.remove()
  }
})
