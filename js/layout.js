// The parts that every page shares: the top menu, the footer, the theme button,
// the links from data/profile.js and the bars that drop when you change page.

const MENU = [
  ['Projects', 'projects.html', 'projects'],
  ['About', 'about.html', 'about'],
  ['Contact', 'contact.html', 'contact'],
]

const currentPage = document.body.dataset.page
const lessMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Which menu item is lit. A project page belongs to "Projects".
const isCurrent = (key) => key === currentPage || (key === 'projects' && currentPage === 'project')
const menuLinks = () => MENU.map(([label, link, key]) => `<a href="${link}" ${isCurrent(key) ? 'aria-current="page"' : ''}>${label}</a>`).join('')

// ---------------------------------------------------------------- Top menu
document.getElementById('site-header').innerHTML = `
  <div class="header-back"></div>
  <div class="shell header-inner">
    <a class="logo" href="index.html">${profile.nickname}</a>
    <div class="header-right">
      <nav class="main-nav" aria-label="Main">${menuLinks()}</nav>
      <button type="button" class="icon-btn" id="theme-button"></button>
      <a class="btn header-resume" data-resume download>${icon('download')} Resume</a>
      <button type="button" class="icon-btn menu-button" id="menu-button" aria-controls="mobile-menu" aria-expanded="false" aria-label="Open menu">${icon('menu', 24)}</button>
    </div>
  </div>
  <div class="mobile-menu swap" id="mobile-menu" hidden>
    <nav aria-label="Main">${menuLinks()}</nav>
    <a class="btn btn-solid" data-resume download>${icon('download')} Download resume</a>
  </div>`

function openMenu(open) {
  const button = document.getElementById('menu-button')
  document.getElementById('mobile-menu').hidden = !open
  document.body.classList.toggle('menu-open', open)
  button.innerHTML = icon(open ? 'close' : 'menu', 24)
  button.setAttribute('aria-expanded', open)
  button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
}
document.getElementById('menu-button').addEventListener('click', () => openMenu(document.getElementById('mobile-menu').hidden))
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') openMenu(false) })
// Close the menu if the screen becomes wide enough to show the normal one.
window.matchMedia('(min-width: 48rem)').addEventListener('change', () => openMenu(false))

// ---------------------------------------------------------------- Light and dark
const isDark = () => document.documentElement.dataset.theme === 'dark'

function drawThemeButton() {
  const button = document.getElementById('theme-button')
  button.innerHTML = icon(isDark() ? 'sun' : 'moon', 20)
  button.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme')
}
document.getElementById('theme-button').addEventListener('click', () => {
  const next = isDark() ? 'light' : 'dark'
  document.documentElement.dataset.theme = next
  try { localStorage.setItem('theme', next) } catch { /* the browser does not allow storage */ }
  drawThemeButton()
})
drawThemeButton()

// ---------------------------------------------------------------- Moving between pages
// A link to another page of the site leaves a note, and the next page shows the falling bars.
function dropCurtain() {
  const curtain = document.createElement('div')
  curtain.className = 'curtain'
  curtain.setAttribute('aria-hidden', 'true')
  curtain.innerHTML = [0, 1, 2, 3, 4, 5].map((i) => `<span style="--i:${i}"></span>`).join('')
  document.body.append(curtain)
  setTimeout(() => curtain.remove(), 1200)
}
try {
  if (sessionStorage.getItem('moved')) dropCurtain()
  sessionStorage.removeItem('moved')
} catch { /* the browser does not allow storage */ }
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]')
  if (!link || link.target || link.hasAttribute('download') || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (!/^[\w-]+\.html/.test(link.getAttribute('href'))) return
  try { sessionStorage.setItem('moved', '1') } catch { /* the browser does not allow storage */ }
})

// ---------------------------------------------------------------- Footer
function drawFooter() {
  // The invitation is left out on the contact page and on project pages, which end in their own way.
  const ask = currentPage === 'contact' || currentPage === 'project' ? '' : `
    <div class="shell footer-ask">
      <a href="contact.html">
        <span class="headline">Have a dataset that needs a closer look?</span>
        <span class="btn">Start a conversation</span>
      </a>
    </div>`
  document.getElementById('site-footer').innerHTML = `${ask}
    <div class="shell">
      <div class="footer-row">
        <p>© ${new Date().getFullYear()} ${profile.name}, ${profile.location}</p>
        <ul class="profile-links" data-profile-links></ul>
        <!-- Delete this line once none of your projects is a demo. -->
        <p class="demo">Projects marked “Demo project” use synthetic data and do not describe work for a client or employer.</p>
      </div>
    </div>`
}

// ---------------------------------------------------------------- Filling in the page
/** LinkedIn and GitHub. Without an address in data/profile.js, the name shows as plain text. */
const profileLinks = () => [['LinkedIn', profile.linkedin], ['GitHub', profile.github]].map(([name, url]) => (
  url ? `<li><a class="link" href="${url}" target="_blank" rel="noreferrer">${name} ${icon('arrowUpRight', 17)}<span class="sr-only">(opens in a new tab)</span></a></li>`
    : `<li><span>${name}: link coming soon</span></li>`)).join('')

/** Splits a page title into letters, so that they can rise one after another. */
function riseTitle(title) {
  const text = title.textContent
  let i = 0
  const words = text.split(' ').map((word) => `<span class="word">${[...word].map((letter) => `<span class="rise"><span style="--i:${i++}">${letter}</span></span>`).join('')}</span>`)
  title.innerHTML = `<span class="sr-only">${text}</span><span aria-hidden="true">${words.join(' ')}</span>`
  title.classList.add('ready')
}

document.addEventListener('DOMContentLoaded', () => {
  drawFooter()
  document.querySelectorAll('[data-icon]').forEach((spot) => { spot.innerHTML = icon(spot.dataset.icon, spot.closest('.icon-btn') ? 20 : 18) })
  document.querySelectorAll('[data-resume]').forEach((link) => { link.href = profile.resume })
  document.querySelectorAll('[data-profile]').forEach((spot) => { spot.textContent = profile[spot.dataset.profile] })
  document.querySelectorAll('[data-profile-links]').forEach((list) => { list.innerHTML = profileLinks() })
  document.querySelectorAll('[data-rise]').forEach(riseTitle)
})
