import type { Item } from './shared';
import {
  periodLabel,
  periodRange,
  type WorkspacePeriod,
} from '../workspace/month';
type Calendar = {
  branch: Item;
  days: number[];
  holidays: { date: string; name: string; description?: string }[];
};
export type Schedule = { today: string; calendar: Calendar[] };
const weekdays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];
export function Tabs({
  items,
  active,
  onChange,
}: {
  items: string[];
  active: string;
  onChange: (t: string) => void;
}) {
  return (
    <nav className="panel mb-5 flex flex-wrap gap-1 !p-2">
      {items.map((t) => (
        <button
          key={t}
          aria-pressed={active === t}
          className="rounded-md px-3 py-2 text-sm text-muted hover:bg-surface-raised aria-pressed:bg-accent/10 aria-pressed:text-accent"
          onClick={() => onChange(t)}
        >
          {t}
        </button>
      ))}
    </nav>
  );
}
export function CalendarList({
  data,
  upcoming = false,
}: {
  data: Schedule;
  upcoming?: boolean;
}) {
  return (
    <section className="panel space-y-4 text-sm">
      <h2>{upcoming ? 'Upcoming holidays' : 'Holidays and weekly offs'}</h2>
      {!data.calendar.length && (
        <p className="text-muted">No team branches to display.</p>
      )}
      {data.calendar.map(({ branch, days, holidays }) => {
        const rows = upcoming
          ? holidays
              .filter((h) => h.date >= data.today)
              .sort((a, b) => a.date.localeCompare(b.date))
              .slice(0, 3)
          : holidays;
        return (
          <div key={branch.id}>
            <h3 className="font-medium">{branch.name}</h3>
            <p className="my-2 text-muted">
              Weekly off ·{' '}
              {days.map((day) => weekdays[day - 1]).join(', ') || 'Unspecified'}
            </p>
            {!rows.length && (
              <p>No {upcoming ? 'upcoming ' : ''}holidays listed.</p>
            )}
            {rows.map((h) => (
              <div
                className="flex gap-4 border-t border-border py-3"
                key={h.date + h.name}
              >
                <time className="shrink-0 text-accent">
                  {h.date.slice(0, 10)}
                </time>
                <div>
                  {h.name}
                  {h.description && (
                    <p className="text-muted">{h.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}

export function DashboardHolidays({
  data,
  period,
}: {
  data: Schedule;
  period: WorkspacePeriod;
}) {
  const { start, end } = periodRange(period);
  const grouped = new Map<
    string,
    { date: string; name: string; branches: string[] }
  >();
  for (const { branch, holidays } of data.calendar) {
    for (const holiday of holidays) {
      if (holiday.date < start || holiday.date >= end) continue;
      const key = holiday.date + '|' + holiday.name;
      const entry = grouped.get(key) ?? {
        date: holiday.date,
        name: holiday.name,
        branches: [],
      };
      entry.branches.push(branch.name);
      grouped.set(key, entry);
    }
  }
  const upcoming = [...grouped.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);
  return (
    <section className="panel">
      <h2>Holidays</h2>
      <p className="mt-1 text-xs text-muted">
        {periodLabel(period)} · Across company branches
      </p>
      <ul className="mt-2 divide-y divide-border">
        {upcoming.map((holiday) => {
          const date = new Date(holiday.date.slice(0, 10) + 'T00:00:00Z');
          return (
            <li
              className="flex items-center gap-3 py-3"
              key={holiday.date + '|' + holiday.name}
            >
              <time
                dateTime={holiday.date}
                className="grid size-12 shrink-0 place-content-center rounded-lg border border-accent/20 bg-accent/10 text-center text-accent"
              >
                <strong className="text-lg leading-none">
                  {date.getUTCDate()}
                </strong>
                <span className="text-[10px] uppercase">
                  {date.toLocaleDateString(undefined, {
                    month: 'short',
                    timeZone: 'UTC',
                  })}
                </span>
              </time>
              <div className="min-w-0">
                <h3 className="text-sm font-medium">{holiday.name}</h3>
                <p className="mt-1 text-xs text-muted">
                  {holiday.branches.length === data.calendar.length
                    ? 'All visible branches'
                    : holiday.branches.join(', ')}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {!upcoming.length && (
        <p className="mt-4 text-sm text-muted">
          No holidays listed for this period.
        </p>
      )}
      {data.calendar.length > 0 && (
        <details className="mt-3 border-t border-border pt-3 text-xs">
          <summary className="text-accent">Weekly offs by branch</summary>
          <ul className="mt-2 space-y-2 text-muted">
            {data.calendar.map(({ branch, days }) => (
              <li key={branch.id} className="flex justify-between gap-2">
                <span>{branch.name}</span>
                <span className="text-right">
                  {days.map((day) => weekdays[day - 1]).join(', ') ||
                    'Unspecified'}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
