'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  resetThemeSettings,
  setThemeSetting,
  useThemeSetting,
} from '@/providers/theme-provider';
import type { ThemeValue } from '@/providers/theme-settings';

const layouts = [
  {
    value: 'compact',
    label: 'Compact',
    description: 'Space-saving navigation',
  },
  {
    value: 'comfortable',
    label: 'Comfortable',
    description: 'More room for labels',
  },
  {
    value: 'icons',
    label: 'Icon rail',
    description: 'Icons with page tooltips',
  },
] as const;

const colors = [
  { value: 'default', label: 'Theme default' },
  { value: 'lavender', label: 'Soft lavender' },
  { value: 'deep', label: 'Deep lavender' },
] as const;

const fonts = [
  {
    value: 'system',
    label: 'Segoe UI',
    family: '"Segoe UI", system-ui, sans-serif',
  },
  { value: 'arial', label: 'Arial', family: 'Arial, Helvetica, sans-serif' },
  { value: 'verdana', label: 'Verdana', family: 'Verdana, Geneva, sans-serif' },
  { value: 'georgia', label: 'Georgia', family: 'Georgia, serif' },
] as const;

function Option({
  selected,
  onClick,
  children,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      className="theme-option relative min-w-0 text-left"
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
    >
      {children}
      {selected && (
        <span
          className="theme-option-check grid size-5 place-items-center rounded-full"
          aria-hidden
        >
          <Check size={13} strokeWidth={2.5} />
        </span>
      )}
    </button>
  );
}

function LayoutPreview({ layout }: { layout: ThemeValue<'sidebarLayout'> }) {
  return (
    <span className={'theme-layout-preview theme-layout-' + layout} aria-hidden>
      <span className="theme-preview-header">
        <span />
        <span />
        <span />
      </span>
      <span className="theme-preview-body">
        <span className="theme-preview-sidebar">
          {Array.from({ length: 5 }, (_, index) => (
            <span key={index} />
          ))}
        </span>
        <span className="theme-preview-content">
          <span className="theme-preview-banner" />
          <span className="theme-preview-metrics">
            <span />
            <span />
            <span />
          </span>
          <span className="theme-preview-chart" />
        </span>
      </span>
    </span>
  );
}

export function ThemeCustomizer({
  onSidebarChange,
}: {
  onSidebarChange: () => void;
}) {
  const theme = useThemeSetting('theme');
  const layout = useThemeSetting('sidebarLayout');
  const color = useThemeSetting('navigationColor');
  const font = useThemeSetting('font');
  const fontSize = useThemeSetting('fontSize');
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  function close() {
    dialog.current?.close();
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-9 shrink-0"
        aria-label="Theme customizer"
        title="Theme customizer"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal size={19} />
      </Button>
      {open &&
        createPortal(
          <dialog
            ref={dialog}
            aria-labelledby={titleId}
            className="theme-customizer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(100vw,30rem)] max-w-none flex-col overflow-hidden open:flex"
            onClose={() => setOpen(false)}
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                const bounds = event.currentTarget.getBoundingClientRect();
                if (event.clientX < bounds.left || event.clientX > bounds.right)
                  close();
              }
            }}
          >
            <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border p-5">
              <div className="min-w-0">
                <h2 id={titleId} className="!text-xl">
                  Theme customizer
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Changes apply immediately and are saved on this device.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="size-9"
                  aria-label="Reset appearance"
                  title="Reset appearance"
                  onClick={() => {
                    resetThemeSettings();
                    onSidebarChange();
                  }}
                >
                  <RotateCcw size={16} />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="size-9"
                  aria-label="Close theme customizer"
                  onClick={close}
                >
                  <X size={18} />
                </Button>
              </div>
            </header>

            <div className="theme-customizer-content min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Appearance</h3>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { value: 'light', label: 'Light', icon: Sun },
                      { value: 'dark', label: 'Dark', icon: Moon },
                    ] as const
                  ).map(({ value, label, icon: Icon }) => (
                    <Option
                      key={value}
                      selected={theme === value}
                      label={label + ' mode'}
                      onClick={() => setThemeSetting('theme', value)}
                    >
                      <span
                        className={'theme-mode-preview theme-mode-' + value}
                        aria-hidden
                      >
                        <Icon size={23} strokeWidth={1.75} />
                      </span>
                      <span className="block pt-2 text-sm font-medium">
                        {label}
                      </span>
                    </Option>
                  ))}
                </div>
              </section>

              <section className="space-y-3 border-t border-border pt-5">
                <div>
                  <h3 className="text-sm font-semibold">Sidebar layout</h3>
                  <p className="mt-1 text-xs text-muted">
                    Choose how navigation appears on desktop.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {layouts.map((item) => (
                    <Option
                      key={item.value}
                      selected={layout === item.value}
                      label={item.label + ' sidebar'}
                      onClick={() => {
                        setThemeSetting('sidebarLayout', item.value);
                        onSidebarChange();
                      }}
                    >
                      <LayoutPreview layout={item.value} />
                      <span className="mt-2 block text-xs font-semibold">
                        {item.label}
                      </span>
                      <span className="mt-1 block text-[11px] leading-snug text-muted">
                        {item.description}
                      </span>
                    </Option>
                  ))}
                </div>
              </section>

              <section className="space-y-3 border-t border-border pt-5">
                <div>
                  <h3 className="text-sm font-semibold">Navigation colors</h3>
                  <p className="mt-1 text-xs text-muted">
                    Adjust the header and sidebar together.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {colors.map((item) => (
                    <Option
                      key={item.value}
                      label={item.label + ' navigation color'}
                      selected={color === item.value}
                      onClick={() =>
                        setThemeSetting('navigationColor', item.value)
                      }
                    >
                      <span
                        className={
                          'theme-color-swatch theme-color-' + item.value
                        }
                        aria-hidden
                      />
                      <span className="mt-2 block text-xs font-medium">
                        {item.label}
                      </span>
                    </Option>
                  ))}
                </div>
              </section>

              <section className="space-y-3 border-t border-border pt-5">
                <div>
                  <h3 className="text-sm font-semibold">Font customizer</h3>
                  <p className="mt-1 text-xs text-muted">
                    Choose the interface typeface and size.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {fonts.map((item) => (
                    <Option
                      key={item.value}
                      label={item.label + ' font'}
                      selected={font === item.value}
                      onClick={() => setThemeSetting('font', item.value)}
                    >
                      <span
                        className="block text-3xl font-medium leading-tight"
                        style={{ fontFamily: item.family }}
                        aria-hidden
                      >
                        Aa
                      </span>
                      <span className="mt-1 block text-xs font-medium">
                        {item.label}
                      </span>
                    </Option>
                  ))}
                </div>
                <p className="pt-2 text-xs font-semibold text-muted">
                  Font size
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { value: 'small', label: 'Small', size: '0.875rem' },
                      { value: 'default', label: 'Default', size: '1rem' },
                      { value: 'large', label: 'Large', size: '1.125rem' },
                    ] as const
                  ).map((item) => (
                    <Option
                      key={item.value}
                      label={item.label + ' font size'}
                      selected={fontSize === item.value}
                      onClick={() => setThemeSetting('fontSize', item.value)}
                    >
                      <span
                        className="block font-medium"
                        style={{ fontSize: item.size }}
                        aria-hidden
                      >
                        Aa
                      </span>
                      <span className="mt-1 block text-xs font-medium">
                        {item.label}
                      </span>
                    </Option>
                  ))}
                </div>
              </section>
            </div>

            <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border p-5">
              <button
                type="button"
                className="text-xs font-medium text-muted hover:text-accent"
                onClick={() => {
                  resetThemeSettings();
                  onSidebarChange();
                }}
              >
                Reset to default
              </button>
              <Button type="button" onClick={close}>
                Done
              </Button>
            </footer>
          </dialog>,
          document.body,
        )}
    </>
  );
}
