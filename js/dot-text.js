// The dotted "Hi there," on the landing page.
// The dots start as scattered noise and gather into the words. Pointing at them pushes them aside,
// and a click scatters them again. They never leave their box, so they cannot cover other text.

const DOT_FONT = 'Oleo Script' // set in css/style.css. Another font needs its own @font-face there.
const BRIGHT_DOT = '#e8833a' // a few dots use this colour. The rest use --accent from the stylesheet.

/** Finds an even grid of dots inside the lettering, which sits at the bottom centre of the box. */
function dotsFor(text, width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.font = `700 100px "${DOT_FONT}"`
  const box = ctx.measureText(text)
  const natural = { w: box.actualBoundingBoxLeft + box.actualBoundingBoxRight, h: box.actualBoundingBoxAscent + box.actualBoundingBoxDescent }
  const scale = Math.min((width * (width < 640 ? 0.74 : 0.5)) / natural.w, (height * 0.7) / natural.h)
  ctx.setTransform(scale, 0, 0, scale, (width - natural.w * scale) / 2 + box.actualBoundingBoxLeft * scale, height - 6 - box.actualBoundingBoxDescent * scale)
  ctx.fillText(text, 0, 0)
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data

  const gap = Math.max(2.7, scale * 3.3)
  const dots = []
  for (let y = gap, row = 0; y < height; y += gap * 0.87, row++) {
    for (let x = row % 2 ? gap / 2 : 0; x < width; x += gap) {
      if (pixels[(Math.floor(y) * canvas.width + Math.floor(x)) * 4 + 3] > 125) dots.push({ hx: x, hy: y, x: 0, y: 0, vx: 0, vy: 0, wait: 0, bright: Math.random() < 0.13 })
    }
  }
  return { dots, radius: gap * 0.41 }
}

function startDotText(box) {
  const text = box.dataset.text
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  box.append(canvas)
  const ctx = canvas.getContext('2d')
  const still = lessMotion()
  const pointer = { x: -999, y: -999 }
  let layout
  let width = 0
  let height = 0
  let frame = 0
  let last = 0
  let colour = ''

  // One step of movement, 60 times a second whatever the screen's refresh rate.
  const step = () => {
    let moving = false
    const reach = Math.max(30, height * 0.24)
    layout.dots.forEach((dot) => {
      if (dot.wait > 0) {
        dot.wait -= 1
        moving = true
      } else {
        dot.vx += (dot.hx - dot.x) * 0.022
        dot.vy += (dot.hy - dot.y) * 0.022
        dot.vx *= 0.82
        dot.vy *= 0.82
      }
      const px = dot.x - pointer.x
      const py = dot.y - pointer.y
      const distance = Math.hypot(px, py)
      if (distance < reach && distance > 0.1) {
        const push = (1 - distance / reach) * 2.2
        dot.vx += (px / distance) * push
        dot.vy += (py / distance) * push
      }
      dot.x += dot.vx
      dot.y += dot.vy
      // Bounce off the edges, so that no dot can drift over the rest of the page.
      if (dot.x < 2 || dot.x > width - 2) { dot.x = Math.min(width - 2, Math.max(2, dot.x)); dot.vx *= -0.6 }
      if (dot.y < 2 || dot.y > height - 2) { dot.y = Math.min(height - 2, Math.max(2, dot.y)); dot.vy *= -0.6 }
      if (Math.abs(dot.vx) + Math.abs(dot.vy) > 0.02 || Math.abs(dot.hx - dot.x) + Math.abs(dot.hy - dot.y) > 0.3) moving = true
    })
    return moving
  }

  const draw = (now) => {
    frame = 0
    if (!layout) return
    let moving = true
    let steps = last ? Math.min(4, Math.round((now - last) / 16.7)) : 1
    last = now
    while (steps-- > 0) moving = step()
    ctx.clearRect(0, 0, width, height)
    ;[false, true].forEach((bright) => {
      ctx.fillStyle = bright ? BRIGHT_DOT : colour
      ctx.beginPath()
      layout.dots.forEach((dot) => {
        if (dot.bright !== bright) return
        ctx.moveTo(dot.x + layout.radius, dot.y)
        ctx.arc(dot.x, dot.y, layout.radius, 0, 6.284)
      })
      ctx.fill()
    })
    if (moving) wake()
    else last = 0
  }
  // Drawing stops when nothing moves, which saves battery.
  const wake = () => { frame ||= requestAnimationFrame(draw) }

  const scatter = () => layout.dots.forEach((dot) => {
    dot.x = Math.random() * width
    dot.y = Math.random() * height
    dot.vx = (Math.random() - 0.5) * 1.6
    dot.vy = (Math.random() - 0.5) * 1.6
    dot.wait = 34 + Math.random() * 26 + (dot.hx / width) * 34
  })
  const burst = () => {
    if (still || !layout) return
    layout.dots.forEach((dot) => {
      dot.vx = (Math.random() - 0.5) * width * 0.045
      dot.vy = (Math.random() - 0.5) * height * 0.13
      dot.wait = 12 + Math.random() * 22
    })
    wake()
  }

  const resize = () => {
    const box = canvas.getBoundingClientRect()
    if (!box.width || (Math.abs(box.width - width) < 1 && Math.abs(box.height - height) < 1)) return
    const first = !layout
    width = box.width
    height = box.height
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    layout = dotsFor(text, width, height)
    if (first && !still) scatter()
    else layout.dots.forEach((dot) => { dot.x = dot.hx; dot.y = dot.hy })
    wake()
  }
  const recolour = () => {
    colour = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
    wake()
  }
  const move = (event) => {
    if (still) return
    const box = canvas.getBoundingClientRect()
    pointer.x = event.clientX - box.left
    pointer.y = event.clientY - box.top
    wake()
  }
  const leave = () => { pointer.x = -999; pointer.y = -999; wake() }

  const sizes = new ResizeObserver(resize)
  const themes = new MutationObserver(recolour)
  // Wait for the typeface, because the letters are drawn from it.
  Promise.race([document.fonts.load(`700 100px "${DOT_FONT}"`, text), new Promise((done) => setTimeout(done, 1500))]).then(() => {
    recolour()
    sizes.observe(canvas)
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  })
  canvas.addEventListener('pointermove', move, { passive: true })
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('pointercancel', leave)
  canvas.addEventListener('pointerup', (event) => event.pointerType !== 'mouse' && leave())
  canvas.addEventListener('click', burst)
}

startDotText(document.getElementById('dot-text'))
