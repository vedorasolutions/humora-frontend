import type { Item } from './shared';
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
