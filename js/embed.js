// Dashboards made in Power BI or Tableau: a live report, or screenshots of one.

/**
 * Works out what kind of dashboard was pasted into data/projects.js.
 * Accepts a link, or the whole <iframe> code from Power BI or Tableau Public.
 * Returns { tool, bar, src, open } (bar is the height of the tool's own bottom bar, in pixels) or null when the address cannot be shown on a website.
 */
function readEmbed(pasted) {
  if (!pasted) return null
  const address = (/src=["']([^"']+)["']/.exec(pasted)?.[1] ?? pasted).trim().replaceAll('&amp;', '&')
  let url
  try { url = new URL(address) } catch { return null }
  if (url.protocol !== 'https:') return null

  // Only "Publish to web" links open for everyone. Ordinary report links ask visitors to sign in.
  if (url.hostname === 'app.powerbi.com') {
    if (url.pathname !== '/view' || !url.searchParams.get('r')) return null
    return { tool: 'Power BI', bar: 56, src: url.href, open: url.href }
  }

  if (url.hostname === 'public.tableau.com') {
    // Links look like /views/Workbook/Sheet or /app/profile/name/viz/Workbook/Sheet
    const parts = url.pathname.split('/').filter(Boolean)
    const at = parts.findIndex((part) => part === 'views' || part === 'viz')
    const [workbook, sheet] = at < 0 ? [] : parts.slice(at + 1)
    if (!workbook || !sheet) return null
    const view = `https://public.tableau.com/views/${workbook}/${sheet}`
    return { tool: 'Tableau', bar: 40, src: `${view}?:showVizHome=no&:embed=y&:toolbar=yes`, open: `${view}?:showVizHome=no` }
  }
  return null
}

function showEmbeddedDashboard(box, dashboard) {
  const report = readEmbed(dashboard.embed)
  if (report) showLiveReport(box, dashboard, report)
  else if (dashboard.images?.length) showScreenshots(box, dashboard)
  // Seen while you are editing, when the pasted address is not a public one.
  else box.innerHTML = '<p class="dash-message"><strong>This dashboard is not available yet.</strong> The address in projects.js must be a Power BI “Publish to web” link (app.powerbi.com/view?r=…) or a Tableau Public link.</p>'
}

function showLiveReport(box, dashboard, report) {
  const [across, down] = (dashboard.ratio ?? '16 / 9').split('/').map(Number)
  // The report keeps its own shape, with extra room for the tool's bottom bar.
  box.innerHTML = `
    <div class="report-box"><div class="report" style="height: calc(100cqw * ${down / across} + ${report.bar}px)"></div></div>
    <div class="report-foot">
      <p>Built in ${report.tool}. Use the filters and click the charts, as you would in the original.<span class="phone-only"> On a phone, it is easier to read full screen.</span></p>
      <a class="btn" href="${esc(report.open)}" target="_blank" rel="noreferrer">View full screen ${icon('arrowUpRight')}<span class="sr-only">(opens in a new tab)</span></a>
    </div>`
  const frame = box.querySelector('.report')
  const open = () => {
    frame.innerHTML = `<p class="wait">Loading the ${report.tool} report</p><iframe src="${esc(report.src)}" title="${esc(dashboard.title)}" loading="lazy" allowfullscreen></iframe>`
    frame.querySelector('iframe').addEventListener('load', () => frame.querySelector('.wait').remove())
  }
  if (!dashboard.poster) return open()
  frame.innerHTML = `<button type="button" class="poster"><img src="${esc(dashboard.poster)}" alt="" /><span><b>${icon('play', 20)} Open the live ${report.tool} report</b></span></button>`
  frame.querySelector('button').addEventListener('click', open)
}

function showScreenshots(box, dashboard, active = 0) {
  const { images, file } = dashboard
  const page = images[active]
  box.innerHTML = `
    ${images.length > 1 ? `<div class="shot-buttons" role="group" aria-label="Choose a report page">${images.map((image, i) => `<button type="button" class="pill" aria-pressed="${i === active}">${esc(image.name)}</button>`).join('')}</div>` : ''}
    <a class="shot" href="${esc(page.src)}" target="_blank" rel="noreferrer">
      <img class="swap" src="${esc(page.src)}" alt="${esc(page.alt ?? `${dashboard.title}: ${page.name}`)}" />
      <span>${icon('expand', 17)} Full size</span>
    </a>
    ${file ? `<a class="btn" href="${esc(file)}" download>${icon('download')} Download the report file</a>` : ''}`
  box.querySelectorAll('.shot-buttons button').forEach((button, i) => button.addEventListener('click', () => {
    showScreenshots(box, dashboard, i)
    box.querySelectorAll('.shot-buttons button')[i].focus()
  }))
}
