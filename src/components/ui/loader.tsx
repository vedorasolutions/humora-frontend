import { Sparkle } from 'lucide-react';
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
        inline
          ? 'inline-flex items-center align-middle'
          : 'flex min-h-24 w-full flex-col items-center justify-center gap-3 py-3',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'humora-loader relative grid shrink-0 place-items-center',
          inline ? 'size-4' : 'size-14',
        )}
      >
        <span className="humora-loader-track absolute inset-0 rounded-full" />
        <span className="humora-loader-orbit absolute inset-0 rounded-full" />
        {!inline && (
          <span className="brand-mark grid size-9 place-items-center rounded-xl text-white">
            <Sparkle size={19} fill="white" strokeWidth={1.5} />
          </span>
        )}
      </span>
      <span className={inline ? 'sr-only' : 'text-xs font-medium text-muted'}>
        {label}
      </span>
    </span>
  );
}
