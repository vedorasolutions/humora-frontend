import { cn } from '@/lib/utils';

export function Loader({
  label = 'Loading',
  className,
  inline = false,
}: {
  label?: string;
  className?: string;
  inline?: boolean;
}) {
  return (
    <span
      role="status"
      className={cn(
        inline ? 'inline-flex align-middle' : 'flex min-h-20 w-full',
        'items-center justify-center text-accent',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'rounded-full border-2 border-current/20 border-t-current motion-safe:animate-spin',
          inline ? 'size-4' : 'size-8',
        )}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
