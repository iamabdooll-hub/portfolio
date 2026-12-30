// The built-in dashboards: filters, headline figures and chart panels.
// What each dashboard shows is described in data/projects.js, under "dashboard".

async function showDashboard(box, project) {
  const { dashboard, dataset } = project
  const { filters, kpis, measures, charts } = dashboard
  box.innerHTML = '<p class="dash-loading">Loading the dashboard</p>'
  let rows
  try { rows = await loadRows(dataset.file) } catch (error) {
    box.innerHTML = `<p class="dash-message">This dashboard could not load. ${esc(error.message)}</p>`
    return
  }

  const chosen = {} // for example { hub: 'Lagos', quarter: 'Q3' }
  const asTable = new Set() // charts the visitor switched to a table
  const fields = filters.map((filter) => filter.field)

  box.innerHTML = `
    <div class="filters"><div class="scroll-row">
      ${filters.map(({ field, label }) => `
        <div class="filter-group" role="group" aria-label="Filter by ${esc(label.toLowerCase())}"><span>${esc(label)}</span>
          ${distinct(rows, field).map((option) => `<button type="button" class="pill" aria-pressed="false" data-field="${esc(field)}" data-value="${esc(option)}">${esc(option)}</button>`).join('')}
        </div>`).join('')}
      <button type="button" class="clear-filters" hidden>${icon('close')} Clear filters</button>
    </div></div>
    <dl class="kpis">${kpis.map((kpi) => `<div class="kpi"><dt>${esc(measures[kpi.measure].label)}</dt><dd class="value"></dd><dd class="note"></dd></div>`).join('')}</dl>
    <p class="dash-tip">${icon('click', 20)} Click a bar or slice to filter the whole dashboard. Click it again to go back.</p>
    <div class="panels">${charts.map((chart) => `<figure class="panel ${chart.wide ? 'wide' : ''}"></figure>`).join('')}</div>`

  const panels = [...box.querySelectorAll('.panel')]
  const cards = [...box.querySelectorAll('.kpi')]
  const isFiltered = () => Object.values(chosen).some(Boolean)

  // Choosing the same value twice clears it.
  const choose = (field, value) => {
    chosen[field] = chosen[field] === value ? '' : value
    update()
  }

  function update() {
    const filtered = isFiltered()
    const visible = applyFilters(rows, chosen)
    box.querySelectorAll('[data-field]').forEach((button) => button.setAttribute('aria-pressed', chosen[button.dataset.field] === button.dataset.value))
    box.querySelector('.clear-filters').hidden = !filtered
    kpis.forEach((kpi, i) => drawKpi(cards[i], kpi, measures[kpi.measure], measures[kpi.measure].value(table(visible)), filtered))
    charts.forEach((_, i) => drawPanel(i))
  }

  function drawPanel(i) {
    const chart = charts[i]
    const panel = panels[i]
    const filtered = isFiltered()
    // A chart grouped by a filter keeps every bar and highlights the chosen one.
    const canPick = fields.includes(chart.by) && !['line', 'area', 'table'].includes(chart.type)
    const selected = fields.includes(chart.by) && chart.by !== 'quarter' ? chosen[chart.by] || undefined : undefined
    const { data, series } = buildChart(chart, measures, selected ? applyFilters(rows, chosen, chart.by) : applyFilters(rows, chosen))
    const isTable = chart.type === 'table'
    const swap = asTable.has(i) ? 'Show chart' : 'Show as table'

    // The written finding describes the full dataset, so it is hidden while a filter is on.
    const text = !filtered ? chart.insight : selected ? 'Your selection is highlighted, with the others kept for comparison.' : 'Showing your filtered selection.'
    panel.innerHTML = `
      <figcaption>
        <div><h3>${esc(chart.title)}</h3><p>${esc(text)}</p></div>
        ${isTable || !data.length ? '' : `<button type="button" class="icon-btn" aria-label="${swap}: ${esc(chart.title)}" title="${swap}">${icon(asTable.has(i) ? 'chart' : 'table', 20)}</button>`}
      </figcaption>
      <div class="panel-body"></div>`
    const body = panel.querySelector('.panel-body')

    if (!data.length) body.innerHTML = '<p class="panel-empty">No rows match these filters. Clear them to see the chart.</p>'
    else if (isTable || asTable.has(i)) drawTable(body, data, series, columnTitle(chart.by), selected, chart.title)
    // A fixed highlight belongs to the full dataset, so a filter removes it.
    else {
      const onSelect = canPick ? (key) => {
        const byKeyboard = panel.contains(document.activeElement) && document.activeElement.matches('svg:focus-visible')
        choose(chart.by, key)
        if (byKeyboard) panel.querySelector('svg[tabindex]').focus()
      } : undefined
      drawChart(body, filtered && !selected ? { ...chart, highlight: undefined } : chart, data, series, { selected, onSelect })
    }

    panel.querySelector('figcaption button')?.addEventListener('click', () => {
      if (asTable.has(i)) asTable.delete(i)
      else asTable.add(i)
      drawPanel(i)
      panel.querySelector('figcaption button').focus()
    })
  }

  box.querySelector('.filters').addEventListener('click', (event) => {
    const button = event.target.closest('button')
    if (!button) return
    if (button.dataset.field) return choose(button.dataset.field, button.dataset.value)
    fields.forEach((field) => { chosen[field] = '' })
    update()
  })
  update()
}

const columnTitle = (field) => {
  if (field === 'measures') return 'Item'
  const words = field.replaceAll('_', ' ')
  return words[0].toUpperCase() + words.slice(1)
}

// ---------------------------------------------------------------- Headline figures
function drawKpi(card, kpi, measure, value, filtered) {
  countTo(card.querySelector('.value'), value, measure.format)
  const note = card.querySelector('.note')
  if (kpi.target === undefined || value === null) {
    note.textContent = filtered ? 'Filtered selection' : kpi.note ?? ''
    return
  }
  const met = kpi.better === 'lower' ? value <= kpi.target : value >= kpi.target
  const goal = formatValue(kpi.target, measure.format).replace('.0', '').replace(' ', '\u00a0')
  const text = kpi.targetText ? kpi.targetText[met ? 0 : 1] : `${met ? 'Meets' : 'Misses'} target of ${goal}`
  note.innerHTML = `<span class="target ${met ? 'met' : 'missed'}">${icon(met ? 'good' : 'alert')}${esc(text)}</span>`
}

/** Counts from the old figure to the new one, so you can see what a filter changed. */
function countTo(spot, value, format) {
  const from = spot.lastValue
  spot.lastValue = value
  cancelAnimationFrame(spot.frame)
  if (!Number.isFinite(value) || !Number.isFinite(from) || from === value || lessMotion()) {
    spot.textContent = formatValue(value, format)
    return
  }
  const began = performance.now()
  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - began) / 480))
    spot.textContent = formatValue(t === 1 ? value : from + (value - from) * (1 - (1 - t) ** 3), format)
    if (t < 1) spot.frame = requestAnimationFrame(step)
  }
  spot.frame = requestAnimationFrame(step)
}
