// The page for one project. It reads the project's name from the address
// (project.html?project=retail-inventory) and fills in the page from data/projects.js.

const slug = new URLSearchParams(window.location.search).get('project')
const project = projectBySlug(slug)

if (project) showProject()
else {
  document.getElementById('project').hidden = true
  document.getElementById('project-missing').hidden = false
  document.title = `Page not found | ${profile.name}`
}

function showProject() {
  const put = (field, text) => { document.querySelector(`[data-field="${field}"]`).textContent = text }
  const { dashboard, cover } = project

  document.title = `${project.title} | ${profile.name}`
  document.querySelector('meta[name="description"]').content = project.description

  put('industry', project.industry)
  put('headline', project.headline)
  put('title', project.title)
  put('question', project.question)
  put('dashboardTitle', dashboard.title)
  document.querySelector('[data-field="status"]').outerHTML = statusLabel(project)
  document.getElementById('project-header').classList.add(toneOf(project))
  document.getElementById('demo-note').hidden = project.status !== 'demo'
  document.getElementById('go-to-dashboard').addEventListener('click', () => document.getElementById('dashboard').scrollIntoView())

  const chart = document.getElementById('project-chart')
  if (cover.image) chart.innerHTML = `<img src="${esc(cover.image)}" alt="${esc(cover.alt ?? '')}" />`
  else drawScrubChart(chart, project, { live: true })

  showNotes()
  if (project.guess) showGuess()

  const dashboardBox = document.getElementById('dashboard-body')
  if (dashboard.embed || dashboard.images) showEmbeddedDashboard(dashboardBox, dashboard)
  else showDashboard(dashboardBox, project)

  const points = (items) => items.map(([title, text]) => `<li><h3 class="title">${esc(title)}</h3><p>${esc(text)}</p></li>`).join('')
  document.getElementById('findings').innerHTML = points(project.findings)
  document.getElementById('recommendations').innerHTML = points(project.recommendations)

  const next = projects[(projects.indexOf(project) + 1) % projects.length]
  const link = document.getElementById('next-project')
  link.href = projectLink(next)
  link.classList.add(toneOf(next))
  link.innerHTML = `<div class="shell"><div><p class="small">Next project: ${esc(next.industry)}</p><p class="headline">${esc(next.headline)}</p></div>${icon('arrowUpRight', 80, 1.4)}</div>`
}

// ---------------------------------------------------------------- How I approached it
function showNotes() {
  const { dataset, dashboard } = project
  const bullets = (items) => `<ul class="bullets lead">${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`
  const definitions = (items) => `<dl class="definitions">${items.map(([term, text]) => `<div><dt>${esc(term)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl>`

  const tools = `<p class="tools"><strong>Tools:</strong> ${esc(project.tools.join(', '))}.${dashboard.embed || dashboard.images ? '' : ' The dashboard here is a web version, so you can explore it without installing anything.'}</p>`
  const sections = [
    ['Overview', `<div class="paragraphs lead">${project.overview.map((text) => `<p>${esc(text)}</p>`).join('')}</div>`],
    ['Objectives', bullets(project.objectives)],
    ['Dataset', `<p class="summary lead">${esc(dataset.summary)}</p>
      ${dataset.fields ? definitions(dataset.fields) : ''}
      ${dataset.file ? `<button type="button" class="btn" data-download>${icon('download')} Download the dataset (CSV)</button>` : ''}`],
    ['Cleaning', bullets(project.cleaning)],
    ['Method and tools', `${bullets(project.methodology)}${tools}${project.sql ? `<pre tabindex="0"><code>${esc(project.sql)}</code></pre>` : ''}`],
    ['KPI definitions', definitions(project.kpis)],
    ['Limitations', bullets(project.limitations)],
  ]

  const tabs = document.getElementById('notes-tabs')
  const panel = document.getElementById('notes-panel')
  tabs.innerHTML = sections.map(([name], i) => `<button type="button" role="tab" id="note-${i}" aria-controls="notes-panel">${name}</button>`).join('')
  const buttons = [...tabs.children]

  const open = (active) => {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-selected', i === active)
      button.tabIndex = i === active ? 0 : -1
    })
    panel.setAttribute('aria-labelledby', `note-${active}`)
    panel.innerHTML = `<div class="swap">${sections[active][1]}</div>`
    panel.querySelector('[data-download]')?.addEventListener('click', () => downloadCsv(dataset.file))
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => open(i)))
  tabs.addEventListener('keydown', (event) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = (buttons.indexOf(document.activeElement) + step + buttons.length) % buttons.length
    open(next)
    buttons[next].focus()
  })
  open(0)
}

/** Saves the dataset on the visitor's computer as a CSV file. */
async function downloadCsv(file) {
  await loadRows(file)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([DATASETS[file]], { type: 'text/csv' }))
  link.download = file
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

// ---------------------------------------------------------------- Take a guess first
/** Asks the visitor to predict the answer, then shows it from the data. */
async function showGuess() {
  const { guess } = project
  const box = document.getElementById('guess')
  box.innerHTML = '<div class="shell section"></div>'
  let points
  try { points = await pointsFor(project, guess) } catch { box.innerHTML = ''; return }
  const { data, label, format } = points

  const direction = guess.best === 'lowest' ? 1 : -1
  const ranked = [...data].sort((a, b) => (a.s0 - b.s0) * direction)
  const answer = ranked[0]
  const most = Math.max(...data.map((row) => Math.abs(row.s0)))
  const PLACES = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth']

  const draw = (choice) => {
    const right = choice === answer.key
    const picked = ranked.find((row) => row.key === choice)
    const heading = !choice ? 'Take a guess first.' : right ? 'You called it.' : 'Not quite.'
    const text = !choice ? guess.question
      : `The answer: ${answer.name}, at ${formatValue(answer.s0, format)}${guess.unit ? ` ${guess.unit}` : ''}.${right ? '' : ` ${picked.name} comes ${PLACES[ranked.indexOf(picked)] ?? 'lower'}.`}`

    const options = (choice ? ranked : data).map((row, i) => {
      if (!choice) return `<li><button type="button" data-choice="${esc(row.key)}"><span>${esc(row.name)}</span></button></li>`
      const isAnswer = row === answer
      return `<li class="${isAnswer ? 'answer' : ''}"><button type="button" disabled>
        <span class="bar" style="width:${(Math.max(0, row.s0) / most) * 100}%;animation:grow 700ms cubic-bezier(0.2,0.9,0.2,1) ${i * 70}ms backwards"></span>
        <span class="${isAnswer ? 'on-flame' : ''}">${esc(row.name)}${row === picked ? '<small> (your pick)</small>' : ''}</span>
        <span class="${isAnswer && row.s0 === most ? 'on-flame' : ''}">${formatValue(row.s0, format)}</span>
      </button></li>`
    }).join('')

    box.firstElementChild.innerHTML = `
      <section class="guess">
        <div>
          <h2 class="headline">${heading}</h2>
          <p class="lead soft" aria-live="polite">${esc(text)}</p>
          ${choice ? `<button type="button" class="btn" id="guess-again">${icon('again')} Try again</button>` : ''}
        </div>
        <ul aria-label="${esc(choice ? guess.unit ?? label : guess.question)}">${options}</ul>
      </section>`
    box.querySelectorAll('[data-choice]').forEach((button) => button.addEventListener('click', () => {
      draw(button.dataset.choice)
      document.getElementById('guess-again').focus({ preventScroll: true })
    }))
    document.getElementById('guess-again')?.addEventListener('click', () => draw(null))
  }
  draw(null)
}
