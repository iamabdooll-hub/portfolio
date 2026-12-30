// Draws the dashboard charts as SVG, with no outside library.
// drawChart(box, chart, data, series, options) is the way in. The settings for each chart are in data/projects.js.

const SERIES_COLOURS = [1, 2, 3, 4, 5].map((n) => `var(--chart-${n})`)
const QUIET_COLOUR = 'var(--chart-quiet)'
const seriesColour = (i) => SERIES_COLOURS[i % SERIES_COLOURS.length]

const legendFor = (series) => (series.length < 2 ? '' : `<ul class="legend">${series.map((s, i) => `<li><span class="swatch" style="background:${seriesColour(i)}"></span>${esc(s.label)}</li>`).join('')}</ul>`)

// Measures text, so that labels can be wrapped or skipped before they collide.
const ruler = document.createElement('canvas').getContext('2d')
function textWidth(text, size = 14) {
  ruler.font = `${size}px "Funnel Sans", sans-serif`
  return ruler.measureText(text).width
}
function wrapText(text, fits) {
  return String(text).split(' ').reduce((lines, word) => {
    const last = lines[lines.length - 1]
    if (last && fits(`${last} ${word}`)) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
    return lines
  }, [])
}

/** Clean axis steps that always include the target line. */
function scaleFor(chart, data, series) {
  const values = data.flatMap((row) => series.map((s) => row[s.key])).filter(Number.isFinite)
  if (chart.type === 'stacked') values.push(...data.map((row) => series.reduce((sum, s) => sum + (row[s.key] ?? 0), 0)))
  if (chart.target) values.push(chart.target.value)
  const smallest = Math.min(...values)
  const high = Math.max(...values)
  let low = Math.min(Number.isFinite(chart.from) && smallest >= chart.from ? chart.from : 0, smallest)
  if (chart.type === 'line' && !chart.from && low === 0 && smallest > high * 0.6) low = smallest * 0.9
  const rough = (high - low || 1) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough)
  const first = Math.floor(low / step + 1e-9) * step
  let last = Math.ceil(high / step - 1e-9) * step
  if (series[0].format === 'percent' && high <= 100) last = Math.min(last, 100)
  if (first === last) last += step
  const ticks = []
  for (let tick = first; tick <= last + step * 1e-6; tick += step) ticks.push(Number(tick.toPrecision(12)))
  return { first, last, ticks }
}

/** A bar with two rounded corners at its far end. */
function barPath(x, y, w, h, side) {
  const r = Math.min(5, w / 2, h)
  if (side === 'top') return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
  if (side === 'bottom') return `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`
  const q = Math.min(5, h / 2, w)
  if (side === 'left') return `M${x + w},${y}H${x + q}Q${x},${y} ${x},${y + q}V${y + h - q}Q${x},${y + h} ${x + q},${y + h}H${x + w}Z`
  return `M${x},${y}H${x + w - q}Q${x + w},${y} ${x + w},${y + q}V${y + h - q}Q${x + w},${y + h} ${x + w - q},${y + h}H${x}Z`
}

/** Bars named in "highlight", or the one a visitor picked, keep their colour. The others turn grey. */
function barColour(chart, row, selected) {
  const marked = selected ? [selected] : chart.highlight
  return !marked?.length || marked.includes(row.key) ? seriesColour(0) : QUIET_COLOUR
}

// ---------------------------------------------------------------- Each kind of chart
// Every function gives back { height, svg, spots }. A "spot" is where the tooltip points for one row.

function trendChart(chart, data, series, w, { animate }) {
  const height = 280
  const box = { left: 62, right: w - 14, top: 24, bottom: height - 30 }
  const { first, last, ticks } = scaleFor(chart, data, series)
  const y = (value) => box.bottom - ((value - first) / (last - first)) * (box.bottom - box.top)
  const inner = box.right - box.left - 16
  const x = (i) => box.left + 8 + (data.length > 1 ? (inner * i) / (data.length - 1) : inner / 2)
  const moving = animate ? 'animate-fade' : ''

  // Skip some month names when they would touch.
  const widest = Math.max(...data.map((row) => textWidth(row.name)))
  const every = Math.max(1, Math.ceil((widest + 6) / (inner / Math.max(1, data.length - 1))))
  const area = chart.type === 'area'

  const lines = series.map((s, n) => {
    const path = data.map((row, i) => `${i ? 'L' : 'M'}${x(i)},${y(row[s.key])}`).join('')
    const fill = area ? `<path class="${moving}" d="${path}L${x(data.length - 1)},${y(Math.max(0, first))}L${x(0)},${y(Math.max(0, first))}Z" fill="${seriesColour(n)}" opacity="0.14" />` : ''
    const dots = data.length < 4 ? data.map((row, i) => `<circle cx="${x(i)}" cy="${y(row[s.key])}" r="3" fill="var(--card)" stroke="${seriesColour(n)}" stroke-width="3" />`).join('') : ''
    return `${fill}<path class="${moving}" d="${path}" fill="none" stroke="${seriesColour(n)}" stroke-width="3" />${dots}`
  }).join('')

  const svg = `${valueAxis(ticks, y, box, series[0].format)}
    ${data.map((row, i) => ((data.length - 1 - i) % every ? '' : `<text x="${x(i)}" y="${box.bottom + 18}" text-anchor="middle">${esc(row.name)}</text>`)).join('')}
    ${goalLine(chart, y, box)}${lines}`
  const spots = data.map((row, i) => ({ x: x(i), y: Math.min(...series.map((s) => y(row[s.key]))), line: [box.top, box.bottom], dots: series.map((s, n) => ({ y: y(row[s.key]), colour: seriesColour(n) })) }))
  return { height, svg, spots, find: (px) => nearest(spots.map((spot) => spot.x), px) }
}

function columnChart(chart, data, series, w, { selected, animate, canPick }) {
  const stacked = chart.type === 'stacked'
  const single = series.length === 1
  const names = chart.by !== 'month' && chart.by !== 'quarter' // names may need two lines, months do not
  const height = names ? 310 : 280
  const box = { left: 62, right: w - 6, top: 26, bottom: height - (names ? 48 : 30) }
  const { first, last, ticks } = scaleFor(chart, data, series)
  const y = (value) => box.bottom - ((value - first) / (last - first)) * (box.bottom - box.top)
  const band = (box.right - box.left) / data.length
  const middle = (i) => box.left + band * (i + 0.5)
  const together = stacked ? 1 : series.length
  const barWidth = Math.min(stacked ? 48 : 40, (band * 0.68 - (together - 1) * 2) / together)
  const groupWidth = barWidth * together + (together - 1) * 2

  const bars = data.map((row, i) => {
    let base = 0
    return series.map((s, n) => {
      const value = row[s.key]
      if (!Number.isFinite(value)) return ''
      const left = middle(i) - groupWidth / 2 + (stacked ? 0 : n * (barWidth + 2))
      const from = y(stacked ? base : 0)
      const to = y(stacked ? base + value : value)
      base += value
      const up = value >= 0
      const colour = single ? barColour(chart, row, selected) : seriesColour(n)
      const label = single && data.length <= 8 ? `<text class="value-label" x="${middle(i)}" y="${up ? to - 7 : to + 17}" text-anchor="middle">${formatValue(value, s.format).replace(' ', '\u00a0')}</text>` : ''
      const shape = stacked ? `<rect x="${left}" y="${Math.min(from, to)}" width="${barWidth}" height="${Math.abs(from - to)}" fill="${colour}" stroke="var(--card)" stroke-width="2" />`
        : `<path class="${animate ? (up ? 'animate-up' : 'animate-down') : ''}" d="${barPath(left, Math.min(from, to), barWidth, Math.abs(from - to), up ? 'top' : 'bottom')}" fill="${colour}" />`
      return shape + label
    }).join('')
  }).join('')

  const widest = Math.max(...data.map((row) => textWidth(row.name)))
  const every = names ? 1 : Math.max(1, Math.ceil((widest + 5) / band))
  const labels = data.map((row, i) => {
    if (i % every) return ''
    const lines = names ? wrapText(row.name, (text) => text.length <= 11) : [row.name]
    return `<text x="${middle(i)}" y="${box.bottom + (names ? 20 : 18)}" text-anchor="middle" ${names ? 'font-size="13"' : ''}>${lines.map((line, n) => `<tspan x="${middle(i)}" dy="${n ? 15 : 0}">${esc(line)}</tspan>`).join('')}</text>`
  }).join('')

  const svg = `${valueAxis(ticks, y, box, series[0].format)}${labels}
    ${data.map((row, i) => `<rect class="band" data-band="${i}" x="${box.left + band * i}" y="${box.top}" width="${band}" height="${box.bottom - box.top}" />`).join('')}
    <g class="${stacked && animate ? 'animate-fade' : ''}">${bars}</g>
    <line class="axis" x1="${box.left}" x2="${box.right}" y1="${y(Math.max(0, first))}" y2="${y(Math.max(0, first))}" />
    ${goalLine(chart, y, box)}`
  const top = (row) => y(stacked ? series.reduce((sum, s) => sum + (row[s.key] ?? 0), 0) : Math.max(0, ...series.map((s) => row[s.key] ?? 0)))
  return { height, svg, canPick, spots: data.map((row, i) => ({ x: middle(i), y: top(row) })), find: (px) => (px < box.left ? -1 : Math.min(data.length - 1, Math.floor((px - box.left) / band))) }
}

function rowChart(chart, data, series, w, { selected, animate, canPick }) {
  const s = series[0]
  const goal = chart.target
  const height = Math.max(110, data.length * 44 + (goal ? 34 : 14))
  const longest = Math.max(...data.map((row) => row.name.length))
  const nameWidth = Math.min(136, longest * 7.4 + 12)
  const box = { left: nameWidth, right: w - (goal ? 14 : 78), top: goal ? 24 : 4, bottom: height }
  const { first, last } = scaleFor(chart, data, series)
  const x = (value) => box.left + ((value - first) / (last - first)) * (box.right - box.left)
  const band = (box.bottom - box.top) / data.length
  const middle = (i) => box.top + band * (i + 0.5)
  const thick = Math.min(28, band * 0.8)

  const rows = data.map((row, i) => {
    const value = row[s.key]
    const colour = barColour(chart, row, selected)
    const start = Math.min(x(0), x(value))
    const width = Math.abs(x(value) - x(0))
    const lines = wrapText(row.name, (text) => textWidth(text) <= nameWidth - 8)
    // With a target line, values sit inside the bars so that the line never crosses them.
    const label = `<text class="value-label" x="${goal ? start + 10 : start + width + 8}" y="${middle(i) + 5}" ${goal && colour !== QUIET_COLOUR ? 'style="fill:#fff"' : ''}>${formatValue(value, s.format)}</text>`
    return `
      <rect class="band" data-band="${i}" x="${box.left}" y="${box.top + band * i}" width="${box.right - box.left}" height="${band}" />
      <text class="dark-text" x="${box.left - 8}" y="${middle(i) + 5 - (lines.length - 1) * 7.5}" text-anchor="end">${lines.map((line, n) => `<tspan x="${box.left - 8}" dy="${n ? 15 : 0}">${esc(line)}</tspan>`).join('')}</text>
      <path class="${animate ? 'animate-across' : ''}" d="${barPath(start, middle(i) - thick / 2, width, thick, value < 0 ? 'left' : 'right')}" fill="${colour}" />${label}`
  }).join('')

  const svg = `${rows}
    <line class="axis" x1="${x(Math.max(0, first))}" x2="${x(Math.max(0, first))}" y1="${box.top}" y2="${box.bottom}" />
    ${goal ? `<line class="goal" x1="${x(goal.value)}" x2="${x(goal.value)}" y1="${box.top}" y2="${box.bottom}" /><text class="dark-text" x="${x(goal.value)}" y="${box.top - 7}" text-anchor="middle">${esc(goal.label)}</text>` : ''}`
  return { height, svg, canPick, spots: data.map((row, i) => ({ x: Math.max(x(0), x(row[s.key])), y: middle(i) })), find: (px, py) => Math.max(0, Math.min(data.length - 1, Math.floor((py - box.top) / band))) }
}

const nearest = (places, at) => places.reduce((best, place, i) => (Math.abs(place - at) < Math.abs(places[best] - at) ? i : best), 0)

const valueAxis = (ticks, y, box, format) => `${ticks.map((tick) => `
  <line class="grid" x1="${box.left}" x2="${box.right}" y1="${y(tick)}" y2="${y(tick)}" />
  <text x="${box.left - 8}" y="${y(tick) + 5}" text-anchor="end">${formatAxis(tick, format)}</text>`).join('')}
  <line class="axis" x1="${box.left}" x2="${box.right}" y1="${box.bottom}" y2="${box.bottom}" />`

const goalLine = (chart, y, box) => (chart.target ? `
  <line class="goal" x1="${box.left}" x2="${box.right}" y1="${y(chart.target.value)}" y2="${y(chart.target.value)}" />
  <text class="dark-text" x="${box.right - 5}" y="${y(chart.target.value) - 6}" text-anchor="end">${esc(chart.target.label)}</text>` : '')

// ---------------------------------------------------------------- Putting a chart on the page

const CHART_KINDS = { line: trendChart, area: trendChart, column: columnChart, stacked: columnChart, bar: rowChart }

function drawChart(box, chart, data, series, { selected, onSelect } = {}) {
  if (chart.type === 'donut') return drawDonut(box, chart, data, series, { selected, onSelect })
  const kind = CHART_KINDS[chart.type] ?? columnChart

  box.innerHTML = `${legendFor(series)}<div class="chart"><svg tabindex="0" role="img" aria-label="Chart: ${esc(chart.title)}. Use the arrow keys to read each value."></svg><div class="chart-tooltip"></div></div>`
  const area = box.querySelector('.chart')
  const svg = area.querySelector('svg')
  let drawn
  let width = 0

  const draw = () => {
    if (!area.clientWidth || area.clientWidth === width) return
    const animate = !width && !lessMotion()
    width = area.clientWidth
    drawn = kind(chart, data, series, width, { selected, animate, canPick: Boolean(onSelect) })
    svg.setAttribute('width', width)
    svg.setAttribute('height', drawn.height)
    svg.innerHTML = `${drawn.svg}<g data-marker></g>`
    svg.classList.toggle('can-pick', Boolean(onSelect))
  }

  const tooltip = area.querySelector('.chart-tooltip')
  const point = (i) => {
    svg.querySelectorAll('.band').forEach((band) => band.classList.toggle('on', Number(band.dataset.band) === i))
    const spot = drawn.spots[i]
    svg.querySelector('[data-marker]').innerHTML = spot?.dots ? `<line class="cursor" x1="${spot.x}" x2="${spot.x}" y1="${spot.line[0]}" y2="${spot.line[1]}" />${spot.dots.map((dot) => `<circle cx="${spot.x}" cy="${dot.y}" r="6" fill="${dot.colour}" stroke="var(--card)" stroke-width="2.5" />`).join('')}` : ''
    if (spot) placeTooltip(tooltip, spot, width, tooltipText(data[i], series))
    else tooltip.classList.remove('on')
  }
  followPointer(svg, { count: data.length, find: (x, y) => drawn.find(x, y), point, pick: onSelect && ((i) => onSelect(data[i].key)) })

  draw()
  new ResizeObserver(draw).observe(area)
  return undefined
}

function drawDonut(box, chart, data, series, { selected, onSelect }) {
  const total = data.reduce((sum, row) => sum + row.s0, 0)
  const isDim = (row) => selected && selected !== row.key
  const at = (turn, radius) => [105 + radius * Math.sin(turn * 2 * Math.PI), 105 - radius * Math.cos(turn * 2 * Math.PI)]
  let turn = 0
  const spots = []
  const slices = data.map((row, i) => {
    const from = turn
    const to = turn + Math.min(row.s0 / total, 0.9999)
    turn += row.s0 / total
    const [sx, sy] = at((from + to) / 2, 82)
    spots.push({ x: sx, y: sy, from, to: turn })
    const big = to - from > 0.5 ? 1 : 0
    return `<path d="M${at(from, 98)}A98,98 0 ${big} 1 ${at(to, 98)}L${at(to, 66)}A66,66 0 ${big} 0 ${at(from, 66)}Z" fill="${seriesColour(i)}" fill-opacity="${isDim(row) ? 0.22 : 1}" stroke="var(--card)" stroke-width="3" />`
  }).join('')

  box.innerHTML = `
    <div class="donut">
      <div class="chart">
        <svg width="210" height="210" tabindex="0" role="img" class="${onSelect ? 'can-pick' : ''}" aria-label="Chart: ${esc(chart.title)}. Use the arrow keys to read each value."><g class="animate-fade">${slices}</g></svg>
        <p class="donut-total"><strong>${formatValue(total, series[0].format)}</strong><span class="soft">Total</span></p>
        <div class="chart-tooltip"></div>
      </div>
      <ul class="donut-list">${data.map((row, i) => `<li class="${isDim(row) ? 'dim' : ''}"><span class="swatch" style="background:${seriesColour(i)}"></span><span class="name">${esc(row.name)}</span><strong>${formatValue((row.s0 / total) * 100, 'percent')}</strong></li>`).join('')}</ul>
    </div>`
  const tooltip = box.querySelector('.chart-tooltip')
  followPointer(box.querySelector('svg'), {
    count: data.length,
    find: (x, y) => {
      const distance = Math.hypot(x - 105, y - 105)
      const angle = (Math.atan2(x - 105, 105 - y) / (2 * Math.PI) + 1) % 1
      return distance < 62 || distance > 100 ? -1 : spots.findIndex((spot) => angle >= spot.from && angle <= spot.to)
    },
    point: (i) => (i < 0 ? tooltip.classList.remove('on') : placeTooltip(tooltip, spots[i], 210, tooltipText(data[i], series, total))),
    pick: onSelect && ((i) => onSelect(data[i].key)),
  })
}

// ---------------------------------------------------------------- Tooltips

function tooltipText(row, series, total) {
  return `<p class="faint">${esc(row.name)}</p>${series.map((s, i) => {
    const share = total ? ` (${formatValue((row[s.key] / total) * 100, 'percent')})` : ''
    return `<p class="row">${series.length > 1 ? `<i style="background:${seriesColour(i)}"></i>` : ''}<strong>${formatValue(row[s.key], s.format)}${share}</strong>${series.length > 1 ? `<span class="faint">${esc(s.label)}</span>` : ''}</p>`
  }).join('')}`
}

function placeTooltip(tooltip, spot, width, html) {
  tooltip.innerHTML = html
  tooltip.classList.add('on')
  const w = tooltip.offsetWidth
  const h = tooltip.offsetHeight
  // Beside the point, on whichever side has room.
  const left = spot.x + 14 + w <= width ? spot.x + 14 : spot.x - 14 - w
  tooltip.style.transform = `translate(${Math.max(-8, Math.min(left, Math.max(-8, width - w + 8)))}px, ${Math.max(-10, spot.y - h / 2)}px)`
}

/** Moves the tooltip with the mouse, a finger or the arrow keys. A click or Enter picks a bar. */
function followPointer(svg, { count, find, point, pick }) {
  let at = -1
  const place = (event) => {
    const area = svg.getBoundingClientRect()
    return find(event.clientX - area.left, event.clientY - area.top)
  }
  const show = (i) => { at = i; point(i) }
  svg.addEventListener('pointermove', (event) => { const i = place(event); if (i !== at) show(i) })
  svg.addEventListener('pointerdown', (event) => show(place(event)))
  svg.addEventListener('pointerleave', () => show(-1))
  svg.addEventListener('blur', () => show(-1))
  if (pick) svg.addEventListener('click', (event) => { const i = place(event); if (i >= 0) pick(i) })
  svg.addEventListener('keydown', (event) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (move) {
      event.preventDefault()
      show(at < 0 ? (move > 0 ? 0 : count - 1) : (at + move + count) % count)
    } else if (pick && at >= 0 && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      pick(at)
    }
  })
}

// ---------------------------------------------------------------- Tables
function drawTable(box, data, series, firstColumn, selected, caption) {
  const cell = (row, s) => {
    const urgent = s.format === 'text' && /now|low|over/i.test(row[s.key])
    return `<td class="${urgent ? 'urgent' : ''}">${esc(formatValue(row[s.key], s.format))}</td>`
  }
  box.innerHTML = `
    <div class="table-scroll" tabindex="0" role="region" aria-label="${esc(caption)}">
      <table class="data-table">
        <caption class="sr-only">${esc(caption)}</caption>
        <thead><tr><th scope="col">${esc(firstColumn)}</th>${series.map((s) => `<th scope="col">${esc(s.label)}</th>`).join('')}</tr></thead>
        <tbody>${data.map((row) => `<tr class="${selected === row.key ? 'chosen' : ''}"><th scope="row">${esc(row.name)}</th>${series.map((s) => cell(row, s)).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>`
}
