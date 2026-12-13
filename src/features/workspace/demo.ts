export const departments = [
  {
    label: 'Engineering',
    value: 96,
    away: 4,
    shift: 'Day shift',
    leads: ['AK', 'JL', 'RM'],
  },
  {
    label: 'Operations',
    value: 64,
    away: 3,
    shift: 'Morning shift',
    leads: ['NS', 'TW', 'MR'],
  },
  {
    label: 'Sales',
    value: 48,
    away: 2,
    shift: 'Evening shift',
    leads: ['SC', 'AC'],
  },
  {
    label: 'Design',
    value: 32,
    away: 3,
    shift: 'Day shift',
    leads: ['JD', 'AR'],
  },
];
export const total = departments.reduce((sum, d) => sum + d.value, 0);
export const onLeave = departments.reduce((sum, d) => sum + d.away, 0);
export const pending = 8;
export const growth = [205, 211, 208, 219, 216, 226, 240];
export const attendance = [72, 79, 78, 86, 94, 81, 90];
export const previous = [69, 72, 84, 76, 81, 89, 78];
export const leaveTypes = [
  ['Annual', 6],
  ['Sick', 3],
  ['Personal', 2],
  ['Other', 1],
] as const;
export const requests = [
  ['Mia Patel', 'Annual', '3 days'],
  ['Leo Chen', 'Sick', '1 day'],
  ['Noah Roy', 'Personal', '2 days'],
];
