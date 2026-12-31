# Abdooll: portfolio website

Plain HTML, CSS and JavaScript. There is nothing to install and nothing to build: double-click `index.html` to see the site.

## What to open

| To change | Open |
|---|---|
| Greeting and introduction on the landing page | `index.html` |
| About text, experience, education, skills, tools, sectors | `about.html` |
| Contact page text | `contact.html` |
| Email, LinkedIn, GitHub, resume, logo | `data/profile.js` |
| Projects: text, findings, dashboards, which three are featured | `data/projects.js` |
| The picture on a project card | add an image to `covers/` |
| Colours, fonts, sizes, spacing | `css/style.css` (colours are at the top) |
| The top menu and footer | `js/layout.js` |
| Your photo | replace `images/portrait.jpg` with a square picture |
| Your resume | replace the PDF in `resume/` and keep the same name |
| The headings on every project page, or their order | `project.html` |

Edit with [VS Code](https://code.visualstudio.com), save, then refresh the page in your browser. You can also edit files on GitHub with the pencil button.

## Common changes

**A colour.** Open `css/style.css`. The first list holds every colour for the light theme and the next one holds the dark theme. For example, `--accent` is the teal of the main button, the links and the dots.

**The highlight on hover.** In `css/style.css`, section 14 lists everything that turns green when you point at it. Delete a line to stop one. Change `--hover` at the top of the file to use another colour.

**The dotted words.** In `index.html`, find `data-text="Hi there,"`. Change it there and in the text beside it. Short words work best.

**A tool.** In `about.html`, copy a line such as `<li>Power Pivot</li>` and paste it in the group it belongs to.

**A job or a certificate.** In `about.html`, copy one block from `<li>` to `</li>` in the experience or education list, paste it at the top of that list and change the words.

**A card picture.** Name it after the project and put it in `covers/`, for example `ecommerce-sales.png`. The list of names is in `covers/README.md`.

**A new menu link.** Copy an existing page such as `about.html`, give it a new name, then add a line to `MENU` at the top of `js/layout.js`.

## Use your own Power BI or Tableau dashboard

Find the project in `data/projects.js` and add one line to its `dashboard`:

```js
dashboard: {
  title: 'Delivery performance dashboard',
  embed: 'https://app.powerbi.com/view?r=YOUR-CODE',
  // leave the rest as it is
```

- **Power BI:** use File > Embed report > Publish to web (public). It needs a work or school account.
- **Tableau:** publish to Tableau Public, choose Share, and copy the link.
- **Screenshots:** put them in `dashboards/` and use `images` in place of `embed`:

```js
  images: [
    { name: 'Overview', src: 'dashboards/overview.png' },
    { name: 'By hub', src: 'dashboards/by-hub.png' },
  ],
```

Both services make the report public, and people may reach the data behind it. Never publish employer, patient or programme data this way.

## Add a project

Open `templates/power-bi-or-tableau-project.js`, copy the part between the lines, and paste it into the list in `data/projects.js`. Change the text and the `slug`. The page appears at `project.html?project=your-slug`.

`status: 'demo'` shows the "Demo project" label and the note about synthetic data. `'completed'` removes both. Use it only for work you really did, on data that is real.

## Give a built-in dashboard new data

1. Save your table from Excel as **CSV UTF-8** and open it in VS Code.
2. Make a file in `data/datasets/`, such as `clinic-visits.js`. The first line names the CSV, and your data goes between the two backticks:

```js
DATASETS['clinic-visits.csv'] = `month,clinic,booked,missed
2026-01,Clinic A,240,31
2026-01,Clinic B,198,22
`
```

3. In `data/projects.js`, set `dataset.file` to `'clinic-visits.csv'` and describe the filters, measures, headline figures and charts. Copy one of the six projects as a pattern.

Write months as `2026-01` and numbers without commas. A `quarter` column is added for you.

| In Excel | In a measure |
|---|---|
| `=SUM(visits)` | `t.sum('visits')` |
| `=SUMIFS(visits, type, "New")` | `t.sum('visits', (row) => row.type === 'New')` |
| `=SUM(cost)/SUM(visits)` | `ratio(t.sum('cost'), t.sum('visits'))` |
| The same, as a percentage | `share(t.sum('missed'), t.sum('booked'))` |
| Total for the latest month only | `t.latest('closing_stock')` |

Formats: `number`, `decimal`, `percent`, `change`, `days`, `minutes`, `hours`, `times`, `naira`, `text`.
Charts: `line`, `area`, `column`, `stacked`, `bar`, `donut`, `table`.

## Put it online

1. Create a new repository on GitHub and upload everything in this folder.
2. In Vercel, choose Add New > Project and import the repository.
3. Choose Deploy. The settings are already in `vercel.json`, and there is no build step.

Each time you commit a change on GitHub, the live site updates.

Once you know your web address, open each `.html` file and put the address in front of `images/og.png` near the top. LinkedIn and WhatsApp then show a picture when you share the link.

## If something breaks

- **A page is blank or half empty:** a comma, quote or bracket is probably missing in the last file you changed. In the browser, press F12 and open Console. It names the file and the line.
- **You want to go back:** on GitHub, open the file and choose History. Every earlier version is there.
- **A change does not show:** refresh with Ctrl + F5.

## Folder guide

```
index.html  projects.html  project.html  about.html  contact.html  404.html
css/style.css        every colour, size and layout rule, in labelled sections
data/                your details, projects and datasets
js/
  layout.js          top menu, footer, dark theme
  home.js            landing page
  dot-text.js        the dotted greeting
  projects-page.js   filters and cards
  project-page.js    fills in a project page
  scrub-chart.js     the small charts on cards
  dashboard.js       dashboard filters and figures
  charts.js          draws the dashboard charts
  embed.js           Power BI, Tableau and screenshots
  contact.js  helpers.js  icons.js
covers/  dashboards/  images/  fonts/  resume/  templates/
```

Fonts: Funnel Display, Funnel Sans and Oleo Script. Icons: Lucide. All are free to use.
