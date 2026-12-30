// The Projects page: filter buttons, and the projects as cards or as a list.

const list = document.getElementById('project-list')
const filterRow = document.getElementById('project-filters')
let category = 'All'
let view = 'grid'

const cards = (items) => `<div class="projects-grid">${items.map((project) => `
  <article class="swap">
    <a href="${projectLink(project)}" tabindex="-1" aria-hidden="true">${coverBox(project)}</a>
    <div class="card-meta"><p>${esc(project.industry)}</p>${statusLabel(project)}</div>
    <h2 class="title"><a href="${projectLink(project)}">${esc(project.headline)}</a></h2>
    <p class="description">${esc(project.description)}</p>
    <p class="tools">${esc(project.tools.join(', '))}</p>
  </article>`).join('')}</div>`

const names = (items) => `<ul class="projects-list swap">${items.map((project) => `
  <li><a href="${projectLink(project)}"><span class="name">${esc(project.shortTitle)}</span><span class="industry">${esc(project.industry)}</span></a></li>`).join('')}</ul>`

function showProjects() {
  const shown = projects.filter((project) => category === 'All' || project.category === category)
  list.innerHTML = view === 'grid' ? cards(shown) : names(shown)
  fillCovers(list)
  document.getElementById('project-count').textContent = `${shown.length} projects shown`
}

filterRow.innerHTML = ['All', ...new Set(projects.map((project) => project.category))].map((name) => `<button type="button" class="pill" aria-pressed="${name === category}">${esc(name)}</button>`).join('')
filterRow.addEventListener('click', (event) => {
  const button = event.target.closest('button')
  if (!button) return
  category = button.textContent
  filterRow.querySelectorAll('button').forEach((item) => item.setAttribute('aria-pressed', item === button))
  showProjects()
})
document.querySelectorAll('[data-view]').forEach((button, i, all) => button.addEventListener('click', () => {
  view = button.dataset.view
  all.forEach((item) => item.setAttribute('aria-pressed', item === button))
  showProjects()
}))

showProjects()
