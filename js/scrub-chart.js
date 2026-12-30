// The pictures on project cards, and the small chart at the top of a project page.

const FULL_MONTHS = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' }
const toneOf = (project) => `tone-${project.cover.tone ?? 'night'}`

/**
 * Draws a small chart from the project's "cover" settings.
 * With { live: true }, visitors can move across it, or use the arrow keys, to read each value.
 */
async function drawScrubChart(box, project, { live = false } = {}) {
  const { cover } = project
  box.innerHTML = '<div class="scrub"><div class="scrub-top"><p class="scrub-value">&nbsp;</p><p class="scrub-label"></p></div><div class="scrub-plot"></div></div>'
  const plot = box.querySelector('.scrub-plot')
  let points
  try { points = await pointsFor(project, cover, cover.by === 'month' ? undefined : 'desc') } catch { return }
  const { data, label, format } = points
  if (!data.length) return

  const start = Math.max(0, data.findIndex((row) => row.key === cover.start))
  let index = start

  const draw = () => {
    const w = plot.clientWidth
    const h = plot.clientHeight
    const row = data[index]
    const name = `${label}, ${FULL_MONTHS[row.name] ?? row.name}`
    box.querySelector('.scrub-value').textContent = formatValue(row.s0, format)
    box.querySelector('.scrub-label').textContent = name
    if (live) {
      plot.setAttribute('aria-valuenow', index + 1)
      plot.setAttribute('aria-valuetext', `${row.name}: ${formatValue(row.s0, format)}`)
    }

    const values = data.map((item) => item.s0)
    const isLine = cover.shape === 'line'
    const high = Math.max(...values, 0)
    const low = isLine ? Math.min(...values) * 0.8 : Math.min(...values, 0)
    const slot = w / data.length
    const x = (i) => slot * (i + 0.5)
    const y = (value) => 14 + (1 - (value - low) / (high - low || 1)) * (h - 18)
    let marks
    if (isLine) {
      const path = data.map((item, i) => `${i ? 'L' : 'M'}${x(i)},${y(item.s0)}`).join('')
      marks = `
        <path d="${path}L${x(data.length - 1)},${h}L${x(0)},${h}Z" fill="var(--mark)" opacity="0.1" />
        <path d="${path}" fill="none" stroke="var(--mark)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" />
        <line x1="${x(index)}" x2="${x(index)}" y1="${y(row.s0)}" y2="${h}" stroke="var(--picked)" stroke-width="2.5" />
        <circle cx="${x(index)}" cy="${y(row.s0)}" r="9" fill="var(--picked)" />`
    } else {
      marks = data.map((item, i) => `<rect x="${slot * i + slot * 0.07}" width="${slot * 0.86}" y="${Math.min(y(item.s0), y(0))}" height="${Math.max(2, Math.abs(y(item.s0) - y(0)))}" rx="${Math.min(6, slot * 0.12)}" fill="var(--${i === index ? 'picked' : 'mark'})" />`).join('')
      if (low < 0) marks += `<line x1="0" x2="${w}" y1="${y(0)}" y2="${y(0)}" stroke="var(--mark)" stroke-width="1.5" />`
    }
    plot.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true">${marks}</svg>`
  }
  const show = (i) => {
    index = Math.max(0, Math.min(data.length - 1, i))
    draw()
  }

  if (live) {
    const measureName = cover.by ? `${label} by ${cover.by}` : label
    Object.entries({ role: 'slider', tabindex: 0, 'aria-label': measureName, 'aria-valuemin': 1, 'aria-valuemax': data.length }).forEach(([name, value]) => plot.setAttribute(name, value))
    const pick = (event) => {
      const area = plot.getBoundingClientRect()
      show(Math.floor(((event.clientX - area.left) / area.width) * data.length))
    }
    const scrub = box.querySelector('.scrub')
    scrub.addEventListener('pointermove', pick)
    scrub.addEventListener('pointerdown', pick)
    scrub.addEventListener('pointerleave', () => show(start))
    plot.addEventListener('keydown', (event) => {
      const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]
      if (!move) return
      event.preventDefault()
      show(index + move)
    })
  } else {
    box.querySelector('.scrub').setAttribute('aria-hidden', 'true')
  }
  new ResizeObserver(draw).observe(plot)
}

// ---------------------------------------------------------------- Card pictures

/** Looks for covers/<slug>.png, .jpg or .webp. Gives back the first one that exists, or nothing. */
async function findPicture(project) {
  const tries = ['png', 'jpg', 'webp'].map((ending) => new Promise((done) => {
    const picture = new Image()
    picture.onload = () => done(picture.src)
    picture.onerror = () => done('')
    picture.src = `covers/${project.slug}.${ending}`
  }))
  return (await Promise.all(tries)).find(Boolean) ?? project.cover.image
}

const coverBox = (project) => `<div class="cover ${toneOf(project)}" data-cover="${project.slug}"></div>`

/** Fills every cover inside "area" with your picture or, if there is none, with a chart. */
function fillCovers(area) {
  area.querySelectorAll('[data-cover]').forEach(async (box) => {
    const project = projectBySlug(box.dataset.cover)
    const picture = await findPicture(project)
    if (!picture) return drawScrubChart(box, project)
    const image = document.createElement('img')
    image.className = 'cover'
    image.src = picture
    image.alt = project.cover.alt ?? `Dashboard for ${project.shortTitle}`
    box.replaceWith(image)
  })
}
