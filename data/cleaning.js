// The "clean this table" exercise on the About page. The records are invented.
// Each problem names a cell (row and column), what it becomes, and why.
const cleaning = {
  columns: ['ID', 'Clinic', 'Visit date', 'Age', 'Status'],
  rows: [
    ['1042', 'Garki Clinic', '2025-03-04', '34', 'Completed'],
    ['1043', 'garki clinc', '2025-03-04', '27', 'Completed'],
    ['1044', 'Wuse Clinic', '05/03/25', '41', 'Completed'],
    ['1045', 'Wuse Clinic', '2025-03-05', '290', 'Missed'],
    ['1045', 'Wuse Clinic', '2025-03-05', '29', 'Missed'],
    ['1046', 'Kubwa Clinic', '2025-03-06', '', 'Completed'],
  ],
  problems: [
    { row: 1, column: 1, fixed: 'Garki Clinic', why: 'One clinic, two spellings. Left alone, it would be counted as two clinics.' },
    { row: 2, column: 2, fixed: '2025-03-05', why: 'One date format everywhere. Otherwise 5 March can turn into 3 May.' },
    { row: 3, column: 3, remove: true, why: 'Nobody is 290. The next row has the same ID with a believable age, so this one is a mistyped duplicate.' },
    { row: 5, column: 3, fixed: 'Not recorded', why: 'A missing age stays missing. Filling in a zero would pull the average down.' },
  ],
}
