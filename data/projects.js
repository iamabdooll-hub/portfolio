// ---------------------------------------------------------------------------
// YOUR PROJECTS. Cards, project pages and dashboards are all built from this file.
//
// status: 'demo'       shows a "Demo project" label and a note about the data
//         'completed'  shows no demo labels. Use it only for work you really did.
//
// Each built-in dashboard reads one file from data/datasets and has three parts:
//   measures   the calculations (t.sum('column') works like SUM in Excel)
//   kpis       which measures appear as headline figures
//   charts     which measures to draw, and what to group them by
//
// README.md explains how to replace a project, step by step.
//
// Take care with commas and quotes. If a page goes blank after an edit, one of them is probably missing.
// ---------------------------------------------------------------------------
const share = (top, bottom) => {
  const value = ratio(top, bottom)
  return value === null ? null : value * 100
}

const isRevenue = (row) => row.line_type === 'Revenue'
const isCostOfSales = (row) => row.line_type === 'Cost of sales'
const isOperatingCost = (row) => row.line_type === 'Operating cost'
const isCost = (row) => row.line_type !== 'Revenue'
const netProfit = (t) => t.sum('actual_ngn_m', isRevenue) - t.sum('actual_ngn_m', isCost)

const projects = [
  // -------------------------------------------------------------------------
  // HEALTHCARE
  // -------------------------------------------------------------------------
  {
    slug: 'healthcare-operations',
    status: 'personal',
    title: 'Healthcare Operations and Patient Performance Analysis',
    shortTitle: 'Hospital operations',
    industry: 'Healthcare',
    category: 'Operations',
    tools: ['Excel', 'Power BI', 'SQL'],
    description: 'Rainy-season demand pushes emergency waits past 90 minutes, while one department drives most readmissions.',
    headline: 'Hospital waits peak with the rains.',
    cover: { measure: 'wait', by: 'month', shape: 'line', start: '2025-07', tone: 'night' },
    guess: { question: 'Which department sees the most patients return within 30 days?', measure: 'readmission', by: 'department', best: 'highest' },
    question: 'How can hospital management use operational data to improve service delivery and resource allocation?',
    overview: [
      'A one-year operational review of a fictional 235-bed hospital. It follows patients from the waiting room to discharge and asks where time, beds and money are going.',
      'The analysis is built for a hospital management meeting. It separates pressure that comes from the season from pressure that comes from how a department works.',
    ],
    objectives: [
      'Measure monthly admissions, discharges and bed occupancy, and find the peak period.',
      'Compare length of stay, waiting time and readmissions across departments.',
      'Show which departments bring in revenue and which ones consume bed capacity.',
      'Suggest where extra staff or beds would make the most difference.',
    ],
    dataset: {
      file: 'healthcare.csv',
      summary: 'Monthly totals for five departments from January to December 2025. Each row is one department in one month.',
      fields: [
        ['admissions, discharges', 'Inpatients admitted and discharged in the month'],
        ['bed_days, bed_days_available', 'Nights used by discharged patients, and nights the department could offer'],
        ['outpatient_visits, total_wait_minutes', 'Visits, and the sum of minutes waited before being seen'],
        ['readmissions_30d', 'Patients readmitted within 30 days of discharge'],
        ['revenue_ngn_m', 'Revenue in millions of naira'],
      ],
    },
    cleaning: [
      'Load the monthly file with Power Query and set column types before any calculation.',
      'Check that every department has exactly 12 months, so that no trend is caused by a missing row.',
      'Test that discharges never exceed admissions and that bed days never exceed the days available.',
      'Keep total waiting minutes and visits as separate columns, so that averages are weighted by volume.',
    ],
    methodology: [
      'Calculate rates from totals. An average of monthly averages would give a quiet month the same weight as a busy one.',
      'Compare June to September with the rest of the year to isolate the seasonal effect.',
      'Rank departments on waiting time, length of stay and readmissions, then read the three rankings together.',
    ],
    sql: `SELECT department,
       ROUND(1.0 * SUM(bed_days) / SUM(discharges), 1)             AS avg_stay_days,
       ROUND(1.0 * SUM(total_wait_minutes) / SUM(outpatient_visits)) AS avg_wait_min,
       ROUND(100.0 * SUM(readmissions_30d) / SUM(discharges), 1)   AS readmission_pct
FROM   healthcare
GROUP  BY department
ORDER  BY readmission_pct DESC;`,
    kpis: [
      ['Average length of stay', 'Bed days ÷ discharges'],
      ['Average waiting time', 'Total waiting minutes ÷ outpatient visits. Target: 45 minutes'],
      ['30-day readmission rate', 'Readmissions within 30 days ÷ discharges'],
      ['Bed occupancy', 'Bed days used ÷ bed days available. Planning limit: 85%'],
    ],
    findings: [
      ['Demand is seasonal, and beds feel it first', 'June to September brings 36% of the year’s admissions in a third of the months. Occupancy passes the 85% planning limit in July and August, and sits just under it in June and September.'],
      ['Emergency is where patients wait', 'The average emergency wait is 77 minutes, against 34 to 55 minutes elsewhere. In the four peak months it rises to 91 minutes.'],
      ['General Medicine combines the longest stay with the most readmissions', 'Patients stay 6.9 days on average, and 12.7% return within 30 days. The department has 21% of discharges but 37% of readmissions.'],
      ['Surgery earns the most from the fewest patients', 'It handles 15% of admissions and brings in 35% of revenue, with occupancy at 78%.'],
    ],
    recommendations: [
      ['Plan emergency staffing around the season', 'Add triage cover from June to September, when waits are longest, before increasing cover all year.'],
      ['Review General Medicine discharges', 'Start with a sample of readmitted patients. Follow-up calls within a week of discharge are a cheap first test.'],
      ['Agree a flexible bed plan before June', 'Maternity runs at 71% occupancy across the year. Decide in advance which beds can be lent, and when they must return.'],
    ],
    limitations: [
      'The data is synthetic, so the size of each effect is illustrative.',
      'Monthly totals hide daily and hourly peaks. A real review of waiting time would need timestamps.',
      'Readmissions are not adjusted for age or illness severity, so a higher rate does not prove poorer care.',
    ],
    dashboard: {
      title: 'Hospital operations dashboard',
      filters: [{ field: 'department', label: 'Department' }, { field: 'quarter', label: 'Quarter' }],
      measures: {
        admissions: { label: 'Admissions', format: 'number', value: (t) => t.sum('admissions') },
        discharges: { label: 'Discharges', format: 'number', value: (t) => t.sum('discharges') },
        visits: { label: 'Outpatient visits', format: 'number', value: (t) => t.sum('outpatient_visits') },
        stay: { label: 'Length of stay', format: 'days', value: (t) => ratio(t.sum('bed_days'), t.sum('discharges')) },
        wait: { label: 'Average wait', format: 'minutes', value: (t) => ratio(t.sum('total_wait_minutes'), t.sum('outpatient_visits')) },
        readmission: { label: 'Readmission rate', format: 'percent', value: (t) => share(t.sum('readmissions_30d'), t.sum('discharges')) },
        occupancy: { label: 'Bed occupancy', format: 'percent', value: (t) => share(t.sum('bed_days'), t.sum('bed_days_available')) },
        revenue: { label: 'Revenue', format: 'naira', value: (t) => t.sum('revenue_ngn_m') * 1e6 },
      },
      kpis: [
        { measure: 'admissions', note: 'Inpatients admitted' },
        { measure: 'wait', target: 45, better: 'lower' },
        { measure: 'stay', note: 'Per discharged patient' },
        { measure: 'readmission', note: 'Within 30 days' },
        { measure: 'occupancy', note: 'Planning limit 85%' },
        { measure: 'revenue', note: 'All departments' },
      ],
      charts: [
        { type: 'line', title: 'Admissions and discharges by month', insight: 'Admissions climb from May, peak in August and fall back by October.', measures: ['admissions', 'discharges'], by: 'month', wide: true },
        { type: 'bar', title: 'Average waiting time by department', insight: 'Only Emergency and General Medicine miss the 45-minute target.', measures: ['wait'], by: 'department', sort: 'desc', highlight: ['Emergency'], target: { value: 45, label: 'Target 45' } },
        { type: 'line', title: 'Bed occupancy by month', insight: 'Occupancy passes the 85% planning limit in July and August.', measures: ['occupancy'], by: 'month', target: { value: 85, label: 'Limit 85%' }, from: 60 },
        { type: 'bar', title: '30-day readmission rate', insight: 'General Medicine’s rate is almost double the next highest.', measures: ['readmission'], by: 'department', sort: 'desc', highlight: ['General Medicine'] },
        { type: 'bar', title: 'Average length of stay', insight: 'General Medicine patients stay longest, which ties up beds in peak months.', measures: ['stay'], by: 'department', sort: 'desc', highlight: ['General Medicine'] },
        { type: 'donut', title: 'Revenue by department', insight: 'Surgery brings in just over a third of revenue.', measures: ['revenue'], by: 'department' },
        { type: 'area', title: 'Outpatient visits by month', insight: 'Outpatient demand follows the same seasonal curve as admissions.', measures: ['visits'], by: 'month' },
        { type: 'table', title: 'Department scorecard', insight: 'Read across a row to see how one department performs on every measure.', measures: ['admissions', 'stay', 'wait', 'readmission', 'occupancy', 'revenue'], by: 'department', wide: true },
      ],
    },
  },

  // -------------------------------------------------------------------------
  // E-COMMERCE
  // -------------------------------------------------------------------------
  {
    slug: 'ecommerce-sales',
    status: 'personal',
    title: 'E-commerce Sales and Customer Behaviour Analysis',
    shortTitle: 'E-commerce sales',
    industry: 'E-commerce',
    category: 'Sales',
    tools: ['Excel', 'Power BI', 'SQL'],
    description: 'Loyal customers place 17% of orders but bring in 24% of revenue, and their spending doubles during the year.',
    headline: 'November earns nearly twice what January does.',
    cover: { measure: 'revenue', by: 'month', shape: 'column', start: '2025-11', tone: 'teal' },
    guess: { question: 'Which customers spend the most on each order?', measure: 'orderValue', by: 'customer_segment', best: 'highest' },
    question: 'What factors are driving sales performance, and how can the business improve customer retention and revenue?',
    overview: [
      'A sales review of a fictional online store selling six products across four Nigerian regions. It looks past total revenue to see who is buying, what they buy and how much each order is worth.',
      'The main question is whether growth depends on winning new customers or on keeping the ones already there.',
    ],
    objectives: [
      'Track monthly revenue and quarterly growth.',
      'Compare products and regions by revenue and order value.',
      'Split customers into segments and compare what each one contributes.',
      'Identify where retention work is most likely to pay off.',
    ],
    dataset: {
      file: 'ecommerce.csv',
      summary: 'Orders from January to December 2025, summarised by month, region, product and customer segment.',
      fields: [
        ['region, product, category', 'Where the order was delivered and what was bought'],
        ['customer_segment', 'New, Occasional, Loyal or Lapsing at the time of the order'],
        ['orders, units', 'Number of orders and items sold'],
        ['revenue_ngn_k', 'Revenue in thousands of naira'],
      ],
    },
    cleaning: [
      'Standardise product and region names, because one spelling difference splits a category in two.',
      'Remove cancelled and test orders before summarising.',
      'Assign each order to a segment using purchase history up to that date, so that later behaviour does not leak backwards.',
      'Reconcile the summarised revenue with the order-level total.',
    ],
    methodology: [
      'Break revenue into orders multiplied by average order value, so that growth can be traced to one or the other.',
      'Compare segments on share of orders and share of revenue. The gap between the two shows which customers are worth more.',
      'Measure growth quarter on quarter, which smooths out short promotions.',
    ],
    sql: `SELECT customer_segment,
       SUM(orders)                                          AS orders,
       ROUND(1.0 * SUM(revenue_ngn_k) / SUM(orders), 1)     AS avg_order_value_k,
       ROUND(100.0 * SUM(revenue_ngn_k)
             / (SELECT SUM(revenue_ngn_k) FROM ecommerce), 1) AS revenue_share_pct
FROM   ecommerce
GROUP  BY customer_segment
ORDER  BY avg_order_value_k DESC;`,
    kpis: [
      ['Revenue', 'Sum of order value after cancellations'],
      ['Average order value', 'Revenue ÷ orders'],
      ['Repeat-order share', 'Orders from Occasional, Loyal and Lapsing customers ÷ all orders'],
      ['Quarterly growth', 'Change in revenue from the previous quarter'],
    ],
    findings: [
      ['Growth is steady, then the fourth quarter jumps', 'Revenue grows 13% in Q2, 8% in Q3 and 31% in Q4. November alone brings in ₦112m, 38% more than October.'],
      ['Loyal customers spend more on every order', 'Their average order is worth ₦40.7k, against ₦25.2k for new customers. They place 17% of orders and bring in 24% of revenue.'],
      ['Loyal revenue doubled during the year', 'It rises from ₦38m in Q1 to ₦77m in Q4. New-customer revenue grows 55% over the same period.'],
      ['Sales lean on one region and two products', 'Lagos accounts for 41% of revenue. Sneakers and wireless earbuds together make up 44%.'],
    ],
    recommendations: [
      ['Give occasional buyers a reason to return', 'They place 31% of orders at a lower value than loyal customers. Test a second-purchase offer with a control group.'],
      ['Contact lapsing customers before the November peak', 'They already know the store, and November is when they are most likely to buy.'],
      ['Protect stock of the two leading products', 'Sneakers and earbuds bring in 44% of revenue, so a Q4 stockout of either would be costly.'],
    ],
    limitations: [
      'The data is synthetic, so the segment behaviour was designed in and not discovered.',
      'Repeat-order share is based on orders. True retention needs customer-level records over time.',
      'Marketing spend and product cost are not included, so the analysis covers revenue and not profit.',
    ],
    dashboard: {
      title: 'E-commerce sales dashboard',
      filters: [{ field: 'region', label: 'Region' }, { field: 'category', label: 'Category' }, { field: 'quarter', label: 'Quarter' }],
      measures: {
        revenue: { label: 'Revenue', format: 'naira', value: (t) => t.sum('revenue_ngn_k') * 1e3 },
        orders: { label: 'Orders', format: 'number', value: (t) => t.sum('orders') },
        units: { label: 'Units sold', format: 'number', value: (t) => t.sum('units') },
        orderValue: { label: 'Average order value', format: 'naira', value: (t) => ratio(t.sum('revenue_ngn_k') * 1e3, t.sum('orders')) },
        repeat: { label: 'Repeat-order share', format: 'percent', value: (t) => share(t.sum('orders', (row) => row.customer_segment !== 'New'), t.sum('orders')) },
        basket: { label: 'Items per order', format: 'decimal', value: (t) => ratio(t.sum('units'), t.sum('orders')) },
      },
      kpis: [
        { measure: 'revenue', note: 'January to December 2025' },
        { measure: 'orders', note: 'All segments' },
        { measure: 'orderValue', note: 'Revenue per order' },
        { measure: 'repeat', note: 'Orders from existing customers' },
        { measure: 'basket', note: 'Units ÷ orders' },
      ],
      charts: [
        { type: 'area', title: 'Revenue by month', insight: 'Revenue rises all year, then November jumps well above the trend.', measures: ['revenue'], by: 'month', wide: true },
        { type: 'bar', title: 'Average order value by segment', insight: 'A loyal customer’s order is worth 1.6 times a new customer’s.', measures: ['orderValue'], by: 'customer_segment', sort: 'desc', highlight: ['Loyal'] },
        { type: 'donut', title: 'Revenue by customer segment', insight: 'New customers still bring in the largest share of revenue.', measures: ['revenue'], by: 'customer_segment' },
        { type: 'stacked', title: 'Quarterly revenue by segment', insight: 'Loyal revenue doubles from Q1 to Q4, faster than any other segment.', measures: ['revenue'], by: 'quarter', split: 'customer_segment', wide: true },
        { type: 'bar', title: 'Revenue by product', insight: 'Sneakers and earbuds lead, almost level with each other.', measures: ['revenue'], by: 'product', sort: 'desc', highlight: ['Sneakers', 'Wireless earbuds'] },
        { type: 'column', title: 'Revenue by region', insight: 'Lagos brings in more than Abuja and North West combined.', measures: ['revenue'], by: 'region', sort: 'desc', highlight: ['Lagos'] },
        { type: 'table', title: 'Product performance', insight: 'The power bank sells the most units. The blender has the highest order value.', measures: ['revenue', 'orders', 'units', 'orderValue', 'repeat'], by: 'product', sort: 'desc', wide: true },
      ],
    },
  },

  // -------------------------------------------------------------------------
  // SUPPLY CHAIN
  // -------------------------------------------------------------------------
  {
    slug: 'logistics-performance',
    status: 'personal',
    title: 'Supply Chain and Logistics Performance Analysis',
    shortTitle: 'Delivery performance',
    industry: 'Supply Chain and Logistics',
    category: 'Operations',
    tools: ['Excel', 'Power BI'],
    description: 'Port Harcourt handles 14% of shipments but causes 25% of late deliveries, and a third of those leave the warehouse late.',
    headline: 'One hub causes a quarter of all delays.',
    cover: { measure: 'lateShare', by: 'hub', shape: 'column', start: 'Port Harcourt', tone: 'sand' },
    guess: { question: 'In Port Harcourt, what makes the most deliveries late?', measures: ['lateTraffic', 'lateVehicle', 'lateAddress', 'lateWeather', 'lateDispatch'], by: 'measures', where: (row) => row.hub === 'Port Harcourt', unit: 'late deliveries', best: 'highest' },
    question: 'How can a logistics company improve delivery efficiency while controlling operational costs?',
    overview: [
      'A performance review of a fictional delivery company with hubs in five Nigerian cities. It tracks about 51,600 shipments, the time they took, what they cost and why some were late.',
      'The aim is to separate delays the company can control, such as dispatch, from delays it can only plan around, such as weather.',
    ],
    objectives: [
      'Measure on-time delivery against a 90% target, by month, hub and vehicle.',
      'Compare delivery time and cost per shipment across hubs.',
      'Rank the causes of late delivery and find where each one is concentrated.',
      'Recommend fixes that do not raise the cost per shipment.',
    ],
    dataset: {
      file: 'logistics.csv',
      summary: 'Monthly totals for each hub and vehicle type from January to December 2025, with late deliveries recorded by cause.',
      fields: [
        ['hub, vehicle', 'Dispatching hub, and whether a van or motorcycle was used'],
        ['orders_received, shipments', 'Orders accepted and orders sent out'],
        ['on_time_deliveries', 'Shipments delivered within the promised window'],
        ['total_delivery_hours, transport_cost_ngn_k', 'Hours from dispatch to delivery, and cost in thousands of naira'],
        ['late_traffic … late_warehouse_dispatch', 'Late deliveries by main cause. The five causes add up to all late deliveries'],
      ],
    },
    cleaning: [
      'Check that on-time deliveries plus the five late causes equal total shipments in every row.',
      'Confirm that shipments never exceed orders received.',
      'Map free-text delay notes to five agreed causes, so that they can be counted.',
      'Convert all durations to hours and all costs to naira.',
    ],
    methodology: [
      'Calculate on-time rate, delivery time and cost per shipment from totals, so that large hubs carry the right weight.',
      'Compare each hub’s share of late deliveries with its share of shipments. A hub above its share is a bottleneck.',
      'Break late deliveries down by cause within each hub, because the company-wide ranking hides local problems.',
    ],
    kpis: [
      ['On-time delivery rate', 'On-time deliveries ÷ shipments. Target: 90%'],
      ['Average delivery time', 'Total delivery hours ÷ shipments'],
      ['Cost per shipment', 'Transport cost ÷ shipments'],
      ['Order fulfilment rate', 'Shipments ÷ orders received'],
    ],
    findings: [
      ['The company misses its target every month', 'On-time delivery is 82.8% for the year, against a 90% target. It falls to 78.4% in July, during the rains.'],
      ['Port Harcourt is the bottleneck', 'It handles 14% of shipments and 25% of late deliveries. Its on-time rate is 69.2%, and each shipment costs ₦3,091, the highest of any hub.'],
      ['Its main problem is inside the warehouse', 'Late dispatch causes 34% of Port Harcourt’s delays, against 13% in the other hubs combined.'],
      ['Lagos has a different problem', 'Traffic causes 43% of late deliveries there. Company-wide it is the largest single cause, at 31%.'],
    ],
    recommendations: [
      ['Fix dispatch in Port Harcourt first', 'It needs a process change, not more vehicles. Track the time from order to loading each day for a month.'],
      ['Move Lagos vans away from peak traffic', 'Test earlier dispatch on the busiest routes and compare on-time rates before a wider rollout.'],
      ['Quote longer delivery windows from June to September', 'The rains slow every hub. An honest promise costs less than a missed one.'],
    ],
    limitations: [
      'The data is synthetic, including the reasons given for each delay.',
      'Each late delivery has one main cause. Real delays often have several.',
      'Distance is not recorded, so cost and time differences may partly reflect longer routes.',
    ],
    dashboard: {
      title: 'Delivery performance dashboard',
      filters: [{ field: 'hub', label: 'Hub' }, { field: 'vehicle', label: 'Vehicle' }, { field: 'quarter', label: 'Quarter' }],
      measures: {
        shipments: { label: 'Shipments', format: 'number', value: (t) => t.sum('shipments') },
        onTime: { label: 'On-time rate', format: 'percent', value: (t) => share(t.sum('on_time_deliveries'), t.sum('shipments')) },
        lateShare: { label: 'Late deliveries', format: 'percent', value: (t) => share(t.sum('shipments') - t.sum('on_time_deliveries'), t.sum('shipments')) },
        late: { label: 'Late deliveries', format: 'number', value: (t) => t.sum('shipments') - t.sum('on_time_deliveries') },
        hours: { label: 'Average delivery time', format: 'hours', value: (t) => ratio(t.sum('total_delivery_hours'), t.sum('shipments')) },
        unitCost: { label: 'Cost per shipment', format: 'naira', value: (t) => ratio(t.sum('transport_cost_ngn_k') * 1e3, t.sum('shipments')) },
        cost: { label: 'Transport cost', format: 'naira', value: (t) => t.sum('transport_cost_ngn_k') * 1e3 },
        fulfilment: { label: 'Order fulfilment', format: 'percent', value: (t) => share(t.sum('shipments'), t.sum('orders_received')) },
        lateTraffic: { label: 'Traffic', format: 'number', value: (t) => t.sum('late_traffic') },
        lateVehicle: { label: 'Vehicle breakdown', format: 'number', value: (t) => t.sum('late_vehicle_breakdown') },
        lateAddress: { label: 'Wrong address', format: 'number', value: (t) => t.sum('late_wrong_address') },
        lateWeather: { label: 'Weather', format: 'number', value: (t) => t.sum('late_weather') },
        lateDispatch: { label: 'Late dispatch', format: 'number', value: (t) => t.sum('late_warehouse_dispatch') },
      },
      kpis: [
        { measure: 'onTime', target: 90, better: 'higher' },
        { measure: 'shipments', note: 'January to December 2025' },
        { measure: 'hours', note: 'Dispatch to delivery' },
        { measure: 'unitCost', note: 'Transport cost ÷ shipments' },
        { measure: 'fulfilment', note: 'Shipments ÷ orders received' },
      ],
      charts: [
        { type: 'line', title: 'On-time delivery rate by month', insight: 'The rate never reaches the 90% target and is lowest in July.', measures: ['onTime'], by: 'month', target: { value: 90, label: 'Target 90%' }, from: 70, wide: true },
        { type: 'bar', title: 'On-time rate by hub', insight: 'Only Ibadan meets the target. Port Harcourt is about 11 points below the next lowest hub.', measures: ['onTime'], by: 'hub', sort: 'desc', highlight: ['Port Harcourt'], target: { value: 90, label: 'Target 90%' } },
        { type: 'bar', title: 'Late deliveries by cause', insight: 'Traffic is the largest cause overall. Filter by hub to see how the order changes.', measures: ['lateTraffic', 'lateVehicle', 'lateAddress', 'lateWeather', 'lateDispatch'], by: 'measures', valueLabel: 'Late deliveries', sort: 'desc', highlight: ['lateTraffic'] },
        { type: 'column', title: 'Cost per shipment by hub', insight: 'Port Harcourt is the most expensive hub as well as the slowest.', measures: ['unitCost'], by: 'hub', sort: 'desc', highlight: ['Port Harcourt'] },
        { type: 'column', title: 'Average delivery time by hub', insight: 'A Port Harcourt delivery takes nearly twice as long as one from Ibadan.', measures: ['hours'], by: 'hub', sort: 'desc', highlight: ['Port Harcourt'] },
        { type: 'stacked', title: 'Transport cost by month and vehicle', insight: 'Vans carry fewer shipments but account for about two-thirds of the cost.', measures: ['cost'], by: 'month', split: 'vehicle', wide: true },
        { type: 'table', title: 'Hub scorecard', insight: 'Port Harcourt has the lowest on-time rate, the longest delivery time and the highest cost.', measures: ['shipments', 'onTime', 'late', 'hours', 'unitCost', 'fulfilment'], by: 'hub', wide: true },
      ],
    },
  },

  // -------------------------------------------------------------------------
  // FINANCE
  // -------------------------------------------------------------------------
  {
    slug: 'financial-performance',
    status: 'personal',
    title: 'Financial Performance and Expenditure Analysis',
    shortTitle: 'Financial performance',
    industry: 'Finance and Business Operations',
    category: 'Finance',
    tools: ['Excel', 'Power BI'],
    description: 'Sales and Marketing causes two-thirds of the overspend, and its spending rises just as revenue falls short.',
    headline: 'A profitable year, with one month in the red.',
    cover: { measure: 'cash', by: 'month', shape: 'column', start: '2025-07', tone: 'night' },
    guess: { question: 'Which department went furthest over budget?', measure: 'overspendPct', by: 'department', best: 'highest', where: isOperatingCost },
    question: 'How can management monitor financial performance, identify overspending and improve resource allocation?',
    overview: [
      'A budget and profitability review of a fictional trading company with revenue of about ₦1.8bn. It compares what was planned with what happened, month by month and department by department.',
      'The report is designed for a monthly management meeting. It starts with profit, then shows which cost lines moved it and whether cash followed.',
    ],
    objectives: [
      'Track revenue, costs and net margin each month.',
      'Compare budget with actual spending for every department.',
      'Follow net cash flow and flag months under pressure.',
      'Separate overspending that is persistent from one-off timing differences.',
    ],
    dataset: {
      file: 'finance.csv',
      summary: 'Budget, actual and cash figures for seven budget lines from January to December 2025, in millions of naira.',
      fields: [
        ['line_type', 'Revenue, Cost of sales or Operating cost'],
        ['department', 'The five departments with operating budgets. Other lines are marked Company'],
        ['budget_ngn_m, actual_ngn_m', 'Planned and recorded amounts'],
        ['cash_ngn_m', 'Cash received (positive) or paid (negative) in the month'],
      ],
    },
    cleaning: [
      'Map ledger accounts to seven budget lines, so that budget and actual use the same structure.',
      'Check that every line has 12 months of both budget and actual figures.',
      'Agree one sign convention: costs are positive in the profit view and negative in the cash view.',
      'Reconcile monthly totals with the year-end summary before drawing any chart.',
    ],
    methodology: [
      'Build the profit view from the top: revenue, less cost of sales, less operating costs.',
      'Measure variance in naira and as a percentage. A small budget can show a large percentage without mattering much.',
      'Keep profit and cash separate, because revenue is recorded before all of it is collected.',
    ],
    kpis: [
      ['Gross margin', '(Revenue − cost of sales) ÷ revenue'],
      ['Net margin', '(Revenue − all costs) ÷ revenue'],
      ['Operating cost variance', '(Actual − budget) ÷ budget, for operating costs'],
      ['Net cash flow', 'Cash received − cash paid'],
    ],
    findings: [
      ['The year is profitable, but the margin is thin', 'Net margin is 8.2% on revenue of ₦1.79bn. Gross margin holds at 58%, so the pressure comes from operating costs.'],
      ['One department causes most of the overspend', 'Sales and Marketing is ₦29.1m over budget, or 16.8%. That is about two-thirds of the ₦43.4m total operating overspend.'],
      ['The third quarter is the weak point', 'Revenue falls short of budget while marketing spending rises. Net margin drops to 0.5% in July and 1.9% in August.'],
      ['Cash turns negative once', 'July closes with ₦6.4m more going out than coming in, because supplier payments peak when collections are low.'],
    ],
    recommendations: [
      ['Require approval above the marketing budget', 'Ask for an expected return before any extra spending, starting with the campaigns that ran from June to September.'],
      ['Review technology costs before renewal', 'They run 8.2% over budget. Check for licences that are unused or billed twice.'],
      ['Spread supplier payments across the third quarter', 'Negotiating July terms in advance would have kept cash positive.'],
    ],
    limitations: [
      'The data is synthetic and leaves out tax, interest and depreciation, so net margin here is an operating figure.',
      'Collections follow a simple rule: 70% in the month of sale and 30% in the next.',
      'A variance shows where spending moved. It does not show whether the spending was worthwhile.',
    ],
    dashboard: {
      title: 'Financial performance dashboard',
      filters: [{ field: 'quarter', label: 'Quarter' }],
      measures: {
        revenue: { label: 'Revenue', format: 'naira', value: (t) => t.sum('actual_ngn_m', isRevenue) * 1e6 },
        costs: { label: 'Total costs', format: 'naira', value: (t) => t.sum('actual_ngn_m', isCost) * 1e6 },
        revenueVariance: { label: 'Revenue against budget', format: 'change', value: (t) => share(t.sum('actual_ngn_m', isRevenue) - t.sum('budget_ngn_m', isRevenue), t.sum('budget_ngn_m', isRevenue)) },
        grossMargin: { label: 'Gross margin', format: 'percent', value: (t) => share(t.sum('actual_ngn_m', isRevenue) - t.sum('actual_ngn_m', isCostOfSales), t.sum('actual_ngn_m', isRevenue)) },
        netMargin: { label: 'Net margin', format: 'percent', value: (t) => share(netProfit(t), t.sum('actual_ngn_m', isRevenue)) },
        profit: { label: 'Net profit', format: 'naira', value: (t) => netProfit(t) * 1e6 },
        costVariance: { label: 'Operating cost variance', format: 'change', value: (t) => share(t.sum('actual_ngn_m', isOperatingCost) - t.sum('budget_ngn_m', isOperatingCost), t.sum('budget_ngn_m', isOperatingCost)) },
        cash: { label: 'Net cash flow', format: 'naira', value: (t) => t.sum('cash_ngn_m') * 1e6 },
        budget: { label: 'Budget', format: 'naira', value: (t) => t.sum('budget_ngn_m') * 1e6 },
        actual: { label: 'Actual', format: 'naira', value: (t) => t.sum('actual_ngn_m') * 1e6 },
        overspend: { label: 'Over or under', format: 'naira', value: (t) => (t.sum('actual_ngn_m') - t.sum('budget_ngn_m')) * 1e6 },
        overspendPct: { label: 'Variance', format: 'change', value: (t) => share(t.sum('actual_ngn_m') - t.sum('budget_ngn_m'), t.sum('budget_ngn_m')) },
      },
      kpis: [
        { measure: 'revenue', note: 'Budget ₦1.80bn for the year' },
        { measure: 'grossMargin', note: 'After cost of sales' },
        { measure: 'netMargin', note: 'After all costs' },
        { measure: 'costVariance', target: 0, better: 'lower', targetText: ['Within budget', 'Over budget'] },
        { measure: 'cash', note: 'Received less paid' },
      ],
      charts: [
        { type: 'column', title: 'Revenue and total costs by month', insight: 'Costs almost catch up with revenue in July and August.', measures: ['revenue', 'costs'], by: 'month', wide: true },
        { type: 'bar', title: 'Variance from budget by department', insight: 'Sales and Marketing overspends by twice the rate of any other department.', measures: ['overspendPct'], by: 'department', where: isOperatingCost, sort: 'desc', highlight: ['Sales and Marketing'] },
        { type: 'line', title: 'Net margin by month', insight: 'Margin nearly disappears in July and recovers to 14.6% by December.', measures: ['netMargin'], by: 'month' },
        { type: 'column', title: 'Net cash flow by month', insight: 'July is the only month when more cash leaves than arrives.', measures: ['cash'], by: 'month', highlight: ['2025-07'] },
        { type: 'donut', title: 'Operating costs by department', insight: 'Operations is the largest cost, and it stays close to budget.', measures: ['actual'], by: 'department', where: isOperatingCost },
        { type: 'column', title: 'Budget and actual by department', insight: 'The gap is widest in Sales and Marketing.', measures: ['budget', 'actual'], by: 'department', where: isOperatingCost, wide: true },
        { type: 'table', title: 'Departmental expenditure', insight: 'People and Admin is the only department to finish under budget.', measures: ['budget', 'actual', 'overspend', 'overspendPct'], by: 'department', where: isOperatingCost, wide: true },
      ],
    },
  },

  // -------------------------------------------------------------------------
  // PUBLIC HEALTH
  // -------------------------------------------------------------------------
  {
    slug: 'public-health-programme',
    status: 'personal',
    title: 'Public Health Programme Performance Analysis',
    shortTitle: 'Programme coverage',
    industry: 'Public Health and Development',
    category: 'Programme monitoring',
    tools: ['Excel', 'Power BI', 'SQL'],
    description: 'Two of six districts account for over half of the people missed, and the lowest-coverage district also sends the least complete reports.',
    headline: 'Coverage slips when the rains come.',
    cover: { measure: 'coverage', by: 'month', shape: 'line', start: '2025-08', tone: 'teal' },
    guess: { question: 'Which district has the most people still to reach?', measure: 'gap', by: 'district', best: 'highest' },
    question: 'How can programme managers use routine monitoring data to identify performance gaps and improve intervention coverage?',
    overview: [
      'A performance review of a fictional maternal and child health programme in six unnamed districts. It compares people reached with targets, and checks whether the reports behind those figures can be trusted.',
      'Coverage and data quality are shown together on purpose. A low figure from a district with missing reports means something different from a low figure in a complete dataset.',
    ],
    objectives: [
      'Measure coverage against target by district, service and month.',
      'Find out how many people start a service and complete it.',
      'Assess reporting completeness and record accuracy in each district.',
      'Direct supervision visits to the places where they will help most.',
    ],
    dataset: {
      file: 'public-health.csv',
      summary: 'Monthly results for three services in six fictional districts from January to December 2025. It contains no real programme data.',
      fields: [
        ['target, people_reached', 'People the programme planned to reach, and people it recorded'],
        ['completed_course', 'People who finished the full course or follow-up'],
        ['reports_expected, reports_received', 'Facility reports due and submitted'],
        ['records_checked, records_matching', 'Records compared with the source register, and those that matched'],
      ],
    },
    cleaning: [
      'Match facility names to a master list, so that late submissions are not counted as new sites.',
      'Remove duplicate monthly reports and keep the latest version.',
      'Keep missing reports as missing. Replacing them with zero would make coverage look worse than it is.',
      'Check that completions never exceed people reached.',
    ],
    methodology: [
      'Calculate coverage from totals and express the shortfall as a number of people, which is easier to act on.',
      'Read coverage beside reporting completeness and record accuracy for each district.',
      'Compare the last quarter with the previous nine months to see whether performance is changing.',
    ],
    sql: `SELECT district,
       ROUND(100.0 * SUM(people_reached) / SUM(target), 1)            AS coverage_pct,
       SUM(target) - SUM(people_reached)                             AS people_missed,
       ROUND(100.0 * SUM(reports_received) / SUM(reports_expected), 1) AS reporting_pct
FROM   public_health
GROUP  BY district
ORDER  BY coverage_pct;`,
    kpis: [
      ['Coverage', 'People reached ÷ target. Programme goal: 90%'],
      ['Completion rate', 'People who completed the course ÷ people reached'],
      ['Reporting completeness', 'Facility reports received ÷ reports expected'],
      ['Record accuracy', 'Records matching the register ÷ records checked'],
    ],
    findings: [
      ['Two districts account for over half of the gap', 'Districts C and E hold 28% of the target population but 53% of the people missed. Their coverage is 61% and 69%, against 84% to 92% elsewhere.'],
      ['The weakest coverage comes with the weakest data', 'District C submits 80% of expected reports, and 81% of its checked records match the register. Part of its gap may be a reporting gap.'],
      ['Coverage drops in the rainy season', 'It falls to 74% in July and 73% in August, then reaches 89% in November.'],
      ['Reaching people is not the same as finishing the service', 'About 78% of the people reached complete the course. Antenatal visits are lowest on both coverage, at 75%, and completion, at 68%.'],
    ],
    recommendations: [
      ['Send supervision to District C first', 'It combines the largest shortfall with the weakest reporting. Fix the reports and the service gap in the same visit.'],
      ['Find out what changed in October', 'Coverage in Districts C and E improves in the last quarter. If a catch-up campaign caused it, plan the next one earlier.'],
      ['Move outreach ahead of the rains', 'Coverage falls in July and August everywhere. Bringing sessions forward to May and June would protect the annual result.'],
    ],
    limitations: [
      'The data is synthetic. The districts are unnamed so that they cannot be mistaken for real places.',
      'Coverage depends on the target population. If the estimate is wrong, coverage is wrong too.',
      'Where reports are missing, some of the shortfall may be people who were reached but not recorded.',
    ],
    dashboard: {
      title: 'Programme performance dashboard',
      filters: [{ field: 'district', label: 'District' }, { field: 'service', label: 'Service' }, { field: 'quarter', label: 'Quarter' }],
      measures: {
        target: { label: 'Target', format: 'number', value: (t) => t.sum('target') },
        reached: { label: 'People reached', format: 'number', value: (t) => t.sum('people_reached') },
        coverage: { label: 'Coverage', format: 'percent', value: (t) => share(t.sum('people_reached'), t.sum('target')) },
        gap: { label: 'People missed', format: 'number', value: (t) => t.sum('target') - t.sum('people_reached') },
        completion: { label: 'Completion rate', format: 'percent', value: (t) => share(t.sum('completed_course'), t.sum('people_reached')) },
        reporting: { label: 'Reporting completeness', format: 'percent', value: (t) => share(t.sum('reports_received'), t.sum('reports_expected')) },
        accuracy: { label: 'Record accuracy', format: 'percent', value: (t) => share(t.sum('records_matching'), t.sum('records_checked')) },
      },
      kpis: [
        { measure: 'coverage', target: 90, better: 'higher' },
        { measure: 'reached', note: 'Across three services' },
        { measure: 'completion', note: 'Of people reached' },
        { measure: 'reporting', note: 'Reports received on file' },
        { measure: 'accuracy', note: 'Records matching the register' },
      ],
      charts: [
        { type: 'column', title: 'Target and people reached by month', insight: 'The gap opens in July and August, then narrows from October.', measures: ['target', 'reached'], by: 'month', wide: true },
        { type: 'bar', title: 'Coverage by district', insight: 'Districts C and E are well behind the other four.', measures: ['coverage'], by: 'district', sort: 'desc', highlight: ['District C', 'District E'], target: { value: 90, label: 'Goal 90%' } },
        { type: 'column', title: 'Reporting completeness and record accuracy', insight: 'District C is lowest on both measures of data quality.', measures: ['reporting', 'accuracy'], by: 'district', from: 60 },
        { type: 'line', title: 'Coverage by month', insight: 'Coverage peaks in November but stays below the 90% goal all year.', measures: ['coverage'], by: 'month', target: { value: 90, label: 'Goal 90%' }, from: 60 },
        { type: 'column', title: 'Coverage by service', insight: 'Antenatal visits have the lowest coverage of the three services.', measures: ['coverage'], by: 'service', sort: 'desc', highlight: ['Antenatal visits'] },
        { type: 'bar', title: 'People missed by district', insight: 'More than half of the shortfall is in Districts C and E.', measures: ['gap'], by: 'district', sort: 'desc', highlight: ['District C', 'District E'] },
        { type: 'donut', title: 'People reached by service', insight: 'Immunisation makes up nearly half of the people reached.', measures: ['reached'], by: 'service' },
        { type: 'table', title: 'District scorecard', insight: 'Coverage, completion and data quality side by side.', measures: ['target', 'reached', 'coverage', 'completion', 'reporting', 'accuracy'], by: 'district', wide: true },
      ],
    },
  },

  // -------------------------------------------------------------------------
  // RETAIL
  // -------------------------------------------------------------------------
  {
    slug: 'retail-inventory',
    status: 'personal',
    title: 'Retail Sales and Inventory Optimisation',
    shortTitle: 'Retail inventory',
    industry: 'Retail',
    category: 'Sales',
    tools: ['Excel', 'Power BI'],
    description: 'The two best sellers run out most often, while three slow products hold 59% of the money tied up in stock.',
    headline: 'December empties the shelves.',
    cover: { measure: 'daysOut', by: 'month', shape: 'column', start: '2025-12', tone: 'sand' },
    guess: { question: 'Which product spends the most days out of stock?', measure: 'daysOut', by: 'product', best: 'highest' },
    question: 'How can retail businesses reduce stockouts, minimise excess inventory and improve sales performance?',
    overview: [
      'A stock and sales review of a fictional four-store retailer in Abuja, covering eight products. It connects two problems that are often reported separately: shelves that are empty and storerooms that are full.',
      'The analysis asks whether the retailer needs more stock, or the same money placed in different products.',
    ],
    objectives: [
      'Compare revenue by store, product and month.',
      'Measure stock availability and count days lost to stockouts.',
      'Classify products as fast or slow using inventory turnover.',
      'Flag products that finished the year below their reorder level.',
    ],
    dataset: {
      file: 'retail.csv',
      summary: 'Monthly results for eight products in four stores from January to December 2025. Each row is one product in one store.',
      fields: [
        ['units_sold, revenue_ngn_k', 'Sales volume and value'],
        ['cost_of_goods_ngn_k, average_stock_value_ngn_k', 'Cost of items sold, and average value of stock held'],
        ['closing_stock_units, reorder_level_units', 'Units left at month end, and the level that should trigger an order'],
        ['days_out_of_stock, trading_days', 'Days with an empty shelf, and days open'],
      ],
    },
    cleaning: [
      'Match product codes across the sales and stock systems, which often use different names.',
      'Correct negative stock balances, which usually mean that a delivery was not recorded.',
      'Separate returns from sales, so that units sold is not understated.',
      'Check that days out of stock never exceed trading days.',
    ],
    methodology: [
      'Calculate inventory turnover from cost of goods sold, because stock is valued at cost.',
      'Compare each product’s share of stock value with its share of revenue. A large gap shows money tied up in the wrong place.',
      'Use December’s closing stock against the reorder level to produce an action list.',
    ],
    kpis: [
      ['Stock availability', '1 − (days out of stock ÷ trading days). Target: 95%'],
      ['Inventory turnover', 'Cost of goods sold ÷ average stock value'],
      ['Days out of stock', 'Sum of empty-shelf days across all stores and products'],
      ['Reorder status', 'Closing stock compared with reorder level'],
    ],
    findings: [
      ['The best sellers are the ones that run out', 'Rice and cooking oil bring in 56% of revenue and account for 58% of stockout days. Rice is available only 82% of the time.'],
      ['Money is tied up in slow products', 'Standing fans, gift hampers and bedsheets hold 59% of stock value but earn 26% of revenue. They turn over 4 to 6 times a year, against about 24 for rice.'],
      ['December exposes the problem', 'Sales peak at ₦50.3m and stockout days reach 147, more than double the average of the other months.'],
      ['Two products ended the year below their reorder level', 'Rice closed December with 553 units against a level of 718. Cooking oil had 474 against 565.'],
    ],
    recommendations: [
      ['Reorder rice and cooking oil now', 'Raise their reorder levels too, since both ran short in every month of the year.'],
      ['Order seasonal products to a calendar', 'Buy fans ahead of February to April and hampers ahead of November. Hold little stock in between.'],
      ['Shift money from slow stock to fast stock', 'Cutting bedsheet cover from about three months to two would free cash for staples without risking a stockout.'],
    ],
    limitations: [
      'The data is synthetic, and the four store names are areas of Abuja, not real shops.',
      'Sales lost to stockouts are not measured directly, so true demand for staples is higher than units sold.',
      'Supplier lead times are not included. They would be needed to set exact reorder levels.',
    ],
    dashboard: {
      title: 'Retail sales and inventory dashboard',
      filters: [{ field: 'store', label: 'Store' }, { field: 'product', label: 'Product' }, { field: 'quarter', label: 'Quarter' }],
      measures: {
        revenue: { label: 'Revenue', format: 'naira', value: (t) => t.sum('revenue_ngn_k') * 1e3 },
        units: { label: 'Units sold', format: 'number', value: (t) => t.sum('units_sold') },
        availability: { label: 'Availability', format: 'percent', value: (t) => share(t.sum('trading_days') - t.sum('days_out_of_stock'), t.sum('trading_days')) },
        stockValue: { label: 'Average stock value', format: 'naira', value: (t) => ratio(t.sum('average_stock_value_ngn_k') * 1e3, t.months()) },
        // Cost of goods is scaled to a full year, so quarters can be compared with the year.
        turnover: { label: 'Turnover a year', format: 'times', value: (t) => ratio(t.sum('cost_of_goods_ngn_k') * (12 / t.months()), ratio(t.sum('average_stock_value_ngn_k'), t.months())) },
        daysOut: { label: 'Days out of stock', format: 'number', value: (t) => t.sum('days_out_of_stock') },
        closing: { label: 'Closing stock', format: 'number', value: (t) => t.latest('closing_stock_units') },
        reorder: { label: 'Reorder level', format: 'number', value: (t) => t.latest('reorder_level_units') },
        status: { label: 'Status', format: 'text', value: (t) => (t.latest('closing_stock_units') < t.latest('reorder_level_units') ? 'Reorder now' : 'Enough stock') },
      },
      kpis: [
        { measure: 'revenue', note: 'Four stores' },
        { measure: 'units', note: 'Eight products' },
        { measure: 'availability', target: 95, better: 'higher' },
        { measure: 'turnover', note: 'Higher means faster-moving stock' },
        { measure: 'daysOut', note: 'All stores and products' },
      ],
      charts: [
        { type: 'area', title: 'Revenue by month', insight: 'Sales dip mid-year and peak in December.', measures: ['revenue'], by: 'month', wide: true },
        { type: 'bar', title: 'Stock availability by product', insight: 'Rice, cooking oil, fruit juice and detergent miss the 95% target.', measures: ['availability'], by: 'product', sort: 'asc', highlight: ['Rice 5kg', 'Cooking oil 3L'], target: { value: 95, label: 'Target 95%' } },
        { type: 'bar', title: 'Inventory turnover by product', insight: 'Rice turns over more than six times as fast as bedsheets.', measures: ['turnover'], by: 'product', sort: 'desc', highlight: ['Rice 5kg', 'Cooking oil 3L'] },
        { type: 'line', title: 'Seasonal products, units sold by month', insight: 'Fans peak in March, notebooks in September and hampers in December.', measures: ['units'], by: 'month', split: 'product', where: (row) => ['Standing fan', 'Notebook pack', 'Gift hamper'].includes(row.product), wide: true },
        { type: 'column', title: 'Revenue by store', insight: 'Wuse leads, and Kubwa earns just over half as much.', measures: ['revenue'], by: 'store', sort: 'desc', highlight: ['Wuse'] },
        { type: 'bar', title: 'Average stock value by product', insight: 'Slow-moving fans hold more money than any other product.', measures: ['stockValue'], by: 'product', sort: 'desc', highlight: ['Standing fan', 'Gift hamper', 'Bedsheet set'] },
        { type: 'table', title: 'Reorder list', insight: 'Closing stock for the latest month shown, compared with the reorder level.', measures: ['closing', 'reorder', 'status', 'turnover', 'availability', 'daysOut'], by: 'product', wide: true },
      ],
    },
  },
]

const projectBySlug = (slug) => projects.find((project) => project.slug === slug)

// Shown on the landing page, in this order.
const featuredSlugs = ['healthcare-operations', 'ecommerce-sales', 'logistics-performance']

const STATUS_LABELS = { demo: 'Demo project', completed: 'Completed project' }
