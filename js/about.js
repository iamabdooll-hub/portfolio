// The About page: the skill buttons and the "clean this table" exercise.

// ---------------------------------------------------------------- Skills
// Choosing a type of skill lights up its tools. The tools themselves are in about.html.
const skillButtons = [...document.querySelectorAll('.skill-buttons button')]

skillButtons.forEach((button) => button.addEventListener('click', () => {
  const type = button.getAttribute('aria-pressed') === 'true' ? null : button.textContent
  skillButtons.forEach((item) => item.setAttribute('aria-pressed', item.textContent === type))
  document.querySelectorAll('.skill-list li').forEach((skill) => {
    skill.classList.toggle('lit', type !== null && skill.dataset.type === type)
    skill.classList.toggle('dim', type !== null && skill.dataset.type !== type)
  })
}))

// ---------------------------------------------------------------- Clean this table
// Visitors click the problem cells to fix them. The records are in data/cleaning.js.
const { columns, rows: records, problems } = cleaning
const card = document.getElementById('clean-table')
let fixed = []
let lastFixed = null

function drawCleanTable() {
  const done = fixed.length === problems.length
  const removed = problems.filter((problem, i) => problem.remove && fixed.includes(i)).map((problem) => problem.row)
  const note = lastFixed !== null ? problems[lastFixed].why : done ? 'Clean. Now the analysis can start.' : 'Four things are wrong here. Find them and click to fix each one.'

  const cell = (value, r, c) => {
    const i = problems.findIndex((problem) => problem.row === r && problem.column === c)
    if (i < 0) return `<td>${esc(value)}</td>`
    if (fixed.includes(i)) return `<td class="problem"><span class="fixed ${i === lastFixed ? 'swap' : ''}">${esc(problems[i].fixed)}</span></td>`
    return `<td class="problem"><button type="button" data-fix="${i}" aria-label="${esc(columns[c])}: ${esc(value || 'empty')}. Fix this value">${esc(value) || '&nbsp;'}</button></td>`
  }

  card.innerHTML = `
    <div class="table-scroll" tabindex="0" role="region" aria-label="Practice table with data problems">
      <table>
        <thead><tr>${columns.map((name) => `<th scope="col">${esc(name)}</th>`).join('')}</tr></thead>
        <tbody>${records.map((row, r) => (removed.includes(r) ? '' : `<tr>${row.map((value, c) => cell(value, r, c)).join('')}</tr>`)).join('')}</tbody>
      </table>
    </div>
    <div class="clean-foot">
      <div><p class="count">${fixed.length} of ${problems.length} fixed</p><p class="why" aria-live="polite">${esc(note)}</p></div>
      <button type="button" class="btn" id="clean-all">${done ? `${icon('again')} Make it messy again` : `${icon('sparkles')} Clean it for me`}</button>
    </div>`
}

card.addEventListener('click', (event) => {
  const button = event.target.closest('button')
  if (!button) return
  const scrolled = card.querySelector('.table-scroll').scrollLeft
  if (button.dataset.fix) {
    lastFixed = Number(button.dataset.fix)
    fixed.push(lastFixed)
  } else {
    fixed = fixed.length === problems.length ? [] : problems.map((_, i) => i)
    lastFixed = null
  }
  drawCleanTable()
  card.querySelector('.table-scroll').scrollLeft = scrolled
  // Keep the keyboard in the same place after the table is redrawn.
  const target = button.dataset.fix ? card.querySelector('[data-fix]') ?? card.querySelector('#clean-all') : card.querySelector('#clean-all')
  target.focus({ preventScroll: true })
})
drawCleanTable()
