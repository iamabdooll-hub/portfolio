// A complete project for a dashboard made in Power BI or Tableau.
// Copy everything between the lines into the list in data/projects.js, then change the text.
// The example values are placeholders. Replace every one of them.
const template = [
// ------------------------------------------------------------ copy from here
  {
    slug: 'clinic-appointments', // the web address: project.html?project=clinic-appointments
    status: 'demo', // 'demo' for practice work, 'completed' for real work you are allowed to show
    title: 'Clinic Appointments Analysis',
    shortTitle: 'Clinic appointments',
    headline: 'One clinic loses a fifth of its appointments.',
    industry: 'Healthcare',
    category: 'Operations',
    tools: ['Power BI', 'Power Query'],
    description: 'One or two sentences with your main finding.',

    // The chart on the project card. Type the figures from your report.
    // shape: 'column' or 'line'. tone: 'night', 'teal' or 'sand'. start: the bar shown first.
    cover: {
      label: 'Missed appointments', format: 'percent', shape: 'column', start: 'Clinic A', tone: 'teal',
      values: [['Clinic A', 20.4], ['Clinic B', 11.2], ['Clinic C', 9.8], ['Clinic D', 7.1]],
    },

    // Optional. Remove it to hide the question. best: 'highest' or 'lowest'.
    guess: {
      question: 'What is the most common reason for a missed appointment?', best: 'highest', format: 'number', unit: 'appointments',
      values: [['Forgot', 412], ['Transport', 530], ['Work', 288], ['Cost', 173]],
    },

    question: 'The business question you answered?',
    overview: ['What the project is about.', 'Who it is for and what they need to decide.'],
    objectives: ['First objective.', 'Second objective.'],
    dataset: {
      summary: 'Where the data came from, the period it covers and how many rows it has.',
      fields: [['column_name', 'What it means']],
    },
    cleaning: ['What you fixed in Power Query, and why.'],
    methodology: ['How you analysed it. Mention your data model and main DAX measures.'],
    kpis: [['Missed appointment rate', 'Missed ÷ booked']],
    findings: [['The finding in one line', 'The evidence, with figures.'], ['Second finding', 'The evidence.']],
    recommendations: [['The action', 'Why it would help.'], ['Second action', 'Why.'], ['Third action', 'Why.']],
    limitations: ['What the data cannot tell you.'],

    dashboard: {
      title: 'Clinic appointments dashboard',

      // OPTION 1: a live report. Paste the link, or the whole <iframe> code, between the quotes.
      //   Power BI: https://app.powerbi.com/view?r=...
      //   Tableau:  https://public.tableau.com/views/Workbook/Dashboard
      embed: '',
      // Optional: a screenshot in dashboards that shows until the visitor opens the report.
      // poster: 'dashboards/clinic-cover.png',
      // Optional: the shape of your report page. Power BI pages are 16 / 9 unless you changed them.
      // ratio: '16 / 9',

      // OPTION 2: screenshots, when the report cannot go online. Put them in dashboards.
      // images: [
      //   { name: 'Overview', src: 'dashboards/clinic-1.png' },
      //   { name: 'By clinic', src: 'dashboards/clinic-2.png' },
      // ],
      // Optional: let visitors download the report file. Only if its data may be public.
      // file: 'dashboards/clinic.pbix',
    },
  },
// ------------------------------------------------------------ copy to here
]
