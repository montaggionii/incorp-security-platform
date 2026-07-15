import clsx from 'clsx';

const tones: Record<string, string> = {
  active: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  connected: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
  blocked: 'bg-red-500/15 text-red-700 dark:text-red-300',
  suspended: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  open: 'bg-red-500/15 text-red-700 dark:text-red-300',
  reviewing: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  in_progress: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
  resolved: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  closed: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  granted: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  denied: 'bg-red-500/15 text-red-700 dark:text-red-300',
  escalated: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  critical: 'bg-red-600/15 text-red-700 dark:text-red-300',
  high: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
  medium: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  low: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  healthy: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  offline: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  quarantined: 'bg-red-500/15 text-red-700 dark:text-red-300'
};

const labels: Record<string, string> = {
  active: 'Activo',
  connected: 'Conectado',
  blocked: 'Bloqueado',
  suspended: 'Suspendido',
  on_leave: 'Licencia',
  open: 'Abierto',
  reviewing: 'En revision',
  in_progress: 'En progreso',
  resolved: 'Resuelto',
  closed: 'Cerrado',
  granted: 'Permitido',
  denied: 'Denegado',
  escalated: 'Escalado',
  critical: 'Critica',
  high: 'Alta',
  medium: 'Media',
  low: 'Baja',
  healthy: 'Saludable',
  warning: 'Advertencia',
  offline: 'Offline',
  quarantined: 'Cuarentena',
  success: 'Exitoso'
};

export function StatusBadge({ value }: { value: string }) {
  return (
    <span className={clsx('inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold', tones[value] ?? 'bg-slate-500/15 text-slate-600 dark:text-slate-300')}>
      {labels[value] ?? value}
    </span>
  );
}
