// The landing page: the bell curve and the three featured projects.

// ---------------------------------------------------------------- Bell curve
// A normal distribution, with a little unevenness so that it looks like real data.
const BARS = 49
const middle = (BARS - 1) / 2

document.getElementById('bell-curve').innerHTML = Array.from({ length: BARS }, (_, i) => {
  const curve = Math.exp(-(((i - middle) / (BARS / 5.2)) ** 2) / 2)
  const height = i === middle ? 100 : Math.min(100, Math.round((5 + 88 * curve) * (1 + Math.sin(i * 12.9) * 0.035)))
  return `<span class="${i === middle ? 'middle' : ''}" style="height:${height}%;animation-delay:${Math.abs(i - middle) * 16 + 250}ms"></span>`
}).join('')

// ---------------------------------------------------------------- Featured projects
const featured = document.getElementById('featured')

featured.innerHTML = featuredSlugs.map(projectBySlug).filter(Boolean).map((project) => `
  <article class="project-card">
    ${coverBox(project)}
    <div class="card-meta"><p>${esc(project.industry)}</p>${statusLabel(project)}</div>
    <h3>${esc(project.headline)}</h3>
    <p class="description">${esc(project.description)}</p>
    <a class="link" href="${projectLink(project)}">Explore this project<span class="sr-only">: ${esc(project.title)}</span></a>
  </article>`).join('')

fillCovers(featured)
