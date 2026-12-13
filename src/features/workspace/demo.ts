export const departments = [
  { label: 'Engineering', value: 96, color: '#8064c4' },
  { label: 'Operations', value: 64, color: '#42afa4' },
  { label: 'Sales', value: 48, color: '#f3ae62' },
  { label: 'Design', value: 32, color: '#7695e5' },
];
export const total = departments.reduce((sum, d) => sum + d.value, 0);
export const onLeave = 12;
export const pending = 8;
export const leaveWeek = [
  ['Mon', 8, 3],
  ['Tue', 6, 2],
  ['Wed', 10, 4],
  ['Thu', 9, 3],
  ['Fri', 12, 4],
  ['Sat', 3, 1],
  ['Sun', 2, 0],
] as const;
