import { LucideIcon } from 'lucide-react';

export function MetricCard({
  label,
  value,
  delta,
  icon: Icon,
  tone,
  onClick
}: {
  label: string;
  value: string | number;
  delta: string;
  icon: LucideIcon;
  tone: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</span>
        <span className={`rounded-md p-2 ${tone}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <strong className="text-2xl font-semibold tracking-normal text-slate-950 dark:text-white">{value}</strong>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{delta}</span>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        onClick={onClick}
        className="rounded-lg border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-brand-gold dark:border-slate-800 dark:bg-brand-panel"
      >
        {content}
      </button>
    );
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-brand-panel">
      {content}
    </section>
  );
}
