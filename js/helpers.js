// Small tools that several pages use. You should not need to change this file.

// ---------------------------------------------------------------- Text
/** Makes text safe to place inside HTML. */
const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const statusLabel = (project) => `<span class="status status-${project.status}">${esc(STATUS_LABELS[project.status] ?? project.status)}</span>`
const projectLink = (project) => `project.html?project=${project.slug}`

// ---------------------------------------------------------------- Numbers
// Number formats that measures can use, by name.
const group = (value, digits = 0) =>
  value.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits })

function naira(value) {
  const size = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (size >= 1e9) return `${sign}₦${group(size / 1e9, 2)}bn`
  if (size >= 1e6) return `${sign}₦${group(size / 1e6, size >= 1e8 ? 0 : 1)}m`
  if (size >= 1e4) return `${sign}₦${group(size / 1e3, 1)}k`
  return `${sign}₦${group(size)}`
}

const FORMATS = {
  number: (v) => group(v),
  decimal: (v) => group(v, 1),
  percent: (v) => `${group(v, 1)}%`,
  change: (v) => `${v > 0 ? '+' : ''}${group(v, 1)}%`,
  days: (v) => `${group(v, 1)} days`,
  minutes: (v) => `${group(v)} min`,
  hours: (v) => `${group(v, 1)} hrs`,
  times: (v) => `${group(v, 1)}x`,
  naira,
  text: (v) => String(v),
}

function formatValue(value, format = 'number') {
  if (value === null || value === undefined || Number.isNaN(value)) return 'n/a'
  return (FORMATS[format] ?? FORMATS.number)(value)
}

/** Shorter version for chart axes. */
function formatAxis(value, format) {
  if (format === 'naira') {
    if (value === 0) return '₦0'
    const size = Math.abs(value)
    const sign = value < 0 ? '-' : ''
    if (size >= 1e9) return `${sign}₦${Number((size / 1e9).toFixed(2))}bn`
    if (size >= 1e6) return `${sign}₦${Number((size / 1e6).toFixed(1))}m`
    if (size >= 1e3) return `${sign}₦${Number((size / 1e3).toFixed(1))}k`
    return `${sign}₦${size}`
  }
  if (format === 'percent' || format === 'change') return `${Number(value.toFixed(1))}%`
  if (Math.abs(value) >= 10000) return `${Number((value / 1000).toFixed(1))}k`
  return group(value, Number.isInteger(value) ? 0 : 1)
}

// ---------------------------------------------------------------- Calculations
// These work like a pivot table: group the rows, then run a measure on each group.

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Divide safely. Returns null when there is nothing to divide by. */
const ratio = (top, bottom) => (bottom ? top / bottom : null)

/** Turn CSV text into rows. Numbers become numbers; a "month" column (YYYY-MM) also gives a "quarter". */
function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim())
  const split = (line) => {
    const cells = []
    let cell = ''
    let quoted = false
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (quoted && c === '"' && line[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = !quoted
      else if (c === ',' && !quoted) { cells.push(cell); cell = '' }
      else cell += c
    }
    return [...cells, cell].map((value) => value.trim())
  }
  const columns = split(lines[0])
  const rows = lines.slice(1).map((line) => {
    const cells = split(line)
    const row = {}
    columns.forEach((column, i) => {
      const value = cells[i] ?? ''
      row[column] = value !== '' && !Number.isNaN(Number(value)) ? Number(value) : value
    })
    const month = /^\d{4}-(\d{2})/.exec(String(row.month ?? ''))
    if (month) row.quarter = `Q${Math.ceil(Number(month[1]) / 3)}`
    return row
  })
  return { columns, rows }
}

/** What each measure receives. "where" is an optional row test, like SUMIFS in Excel. */
function table(rows) {
  const pick = (where) => (where ? rows.filter(where) : rows)
  return {
    rows,
    sum: (field, where) => pick(where).reduce((total, row) => total + (Number(row[field]) || 0), 0),
    count: (where) => pick(where).length,
    /** Sum for the latest month only. Use it for stock levels and other snapshots. */
    latest: (field, where) => {
      const month = rows.reduce((max, row) => (row.month > max ? row.month : max), '')
      return pick(where).filter((row) => row.month === month).reduce((total, row) => total + (Number(row[field]) || 0), 0)
    },
    /** Number of different months present. */
    months: () => new Set(rows.map((row) => row.month)).size,
  }
}

const distinct = (rows, field) => [...new Set(rows.map((row) => row[field]))]

const labelFor = (field, value) => {
  const month = field === 'month' && /^\d{4}-(\d{2})/.exec(String(value))
  return month ? MONTH_NAMES[Number(month[1]) - 1] : String(value)
}

function applyFilters(rows, filters, skipField) {
  return Object.entries(filters).reduce(
    (kept, [field, value]) => (value && field !== skipField ? kept.filter((row) => row[field] === value) : kept),
    rows,
  )
}

/** Shape rows for one chart: { data: [{ key, name, s0, s1 }], series: [{ key, label, format }] } */
function buildChart(chart, measures, allRows) {
  const rows = chart.where ? allRows.filter(chart.where) : allRows

  if (chart.by === 'measures') {
    const format = measures[chart.measures[0]].format
    const data = chart.measures.map((id) => ({ key: id, name: measures[id].label, s0: measures[id].value(table(rows)) }))
    return { data: sortRows(data, chart.sort), series: [{ key: 's0', label: chart.valueLabel ?? 'Value', format }] }
  }

  const groups = distinct(rows, chart.by)
  let series
  let data
  if (chart.split) {
    const [id] = chart.measures
    const parts = distinct(rows, chart.split)
    series = parts.map((part, i) => ({ key: `s${i}`, label: String(part), format: measures[id].format }))
    data = groups.map((group) => {
      const inGroup = rows.filter((row) => row[chart.by] === group)
      const point = { key: group, name: labelFor(chart.by, group) }
      parts.forEach((part, i) => { point[`s${i}`] = measures[id].value(table(inGroup.filter((row) => row[chart.split] === part))) })
      return point
    })
  } else {
    series = chart.measures.map((id, i) => ({ key: `s${i}`, label: measures[id].label, format: measures[id].format }))
    data = groups.map((group) => {
      const inGroup = table(rows.filter((row) => row[chart.by] === group))
      const point = { key: group, name: labelFor(chart.by, group) }
      chart.measures.forEach((id, i) => { point[`s${i}`] = measures[id].value(inGroup) })
      return point
    })
  }
  return { data: sortRows(data, chart.sort), series }
}

function sortRows(data, sort) {
  if (!sort) return data
  const direction = sort === 'asc' ? 1 : -1
  return [...data].sort((a, b) => (a.s0 - b.s0) * direction)
}

// ---------------------------------------------------------------- Loading data
// Each file in data/datasets adds its CSV text to this list. A file loads only when a chart needs it.
const DATASETS = {}
const waiting = {}

function loadRows(file) {
  waiting[file] ??= new Promise((done, failed) => {
    const script = document.createElement('script')
    script.src = `data/datasets/${file.replace(/\.csv$/, '')}.js`
    script.onload = () => (DATASETS[file] ? done(parseCsv(DATASETS[file]).rows) : failed(new Error(`The first line of ${script.src.split('/').pop()} must name ${file}.`)))
    script.onerror = () => failed(new Error(`No file named ${file.replace(/\.csv$/, '')}.js in data/datasets.`))
    document.head.append(script)
  })
  return waiting[file]
}

/**
 * The values behind a cover or a guess. They come either from numbers typed in data/projects.js
 * ("values", for Power BI and Tableau projects) or from the project's dataset.
 */
async function pointsFor(project, spec, sort) {
  if (spec.values) return { data: spec.values.map(([name, value]) => ({ key: name, name, s0: value })), label: spec.label ?? '', format: spec.format }
  const { measures } = project.dashboard
  const ids = spec.measures ?? [spec.measure]
  const rows = await loadRows(project.dataset.file)
  return { data: buildChart({ measures: ids, by: spec.by, where: spec.where, sort }, measures, rows).data, label: measures[ids[0]].label, format: measures[ids[0]].format }
}
