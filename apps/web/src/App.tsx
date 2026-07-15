import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Camera,
  ChevronRight,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  FileDown,
  Flame,
  GraduationCap,
  KeyRound,
  Lightbulb,
  Lock,
  LogIn,
  MapPinned,
  Network,
  Plus,
  PlayCircle,
  RefreshCw,
  SearchX,
  Server,
  ServerCrash,
  ShieldAlert,
  ShieldCheck,
  Target,
  Trash2,
  Trophy,
  Unlock,
  Users,
  Wrench,
  Wifi,
  X
} from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Shell, ViewKey } from './components/Shell';
import { MetricCard } from './components/MetricCard';
import { StatusBadge } from './components/StatusBadge';
import { BRAND, BrandLogo } from './components/BrandLogo';
import { API_URL, apiRequest, PageResult, queryString } from './lib/api';
import { exportCsv, exportPdfLikeReport } from './lib/export';
import { AccessEvent, AuditLog, Device, Employee, Incident, RealtimeEvent, SecurityAlert, Setting, TrainingOverview, TrainingScenario } from './types/security';

type AnyRow = Record<string, any>;
type Toast = { id: number; type: 'success' | 'error' | 'info'; message: string };
type AuthProfile = {
  name: string;
  email: string;
  role: string;
  department: string;
  company: string;
  country: string;
  accessLevel: string;
  mustChangePassword: boolean;
  onboardingComplete: boolean;
  permissions: string[];
};
type UserPreferences = {
  compact: boolean;
  reduceMotion: boolean;
  maintenance: boolean;
};
type Field = {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'textarea' | 'select' | 'checkbox';
  required?: boolean;
  options?: { label: string; value: string | number | boolean }[];
};
type Column = { key: string; label: string; sortable?: boolean; render?: (row: AnyRow) => ReactNode };
type ResourceConfig = {
  key: ViewKey;
  title: string;
  endpoint: string;
  columns: Column[];
  fields: Field[];
  editFields?: Field[];
  filters?: Field[];
  initialValues: AnyRow;
  transformSubmit?: (values: AnyRow, mode: 'create' | 'edit') => AnyRow;
  rowActions?: (row: AnyRow, helpers: ResourceHelpers) => ReactNode;
};
type ResourceHelpers = {
  edit: (row: AnyRow) => void;
  remove: (row: AnyRow) => void;
  refresh: () => void;
  request: <T>(path: string, options?: RequestInit) => Promise<T>;
  toast: (type: Toast['type'], message: string) => void;
  openInfo: (title: string, body: ReactNode) => void;
};

const dateTime = new Intl.DateTimeFormat('es-DO', { dateStyle: 'medium', timeStyle: 'short' });
const API_QUERY_LIMIT = 10;

function normalizeDate(value?: string) {
  if (!value) return '';
  return value.includes('T') ? value.slice(0, 10) : value;
}

function toNumber(value: unknown) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function totalBy<T extends Record<string, unknown>>(items: T[] | undefined, key: keyof T, value: string) {
  return toNumber((items ?? []).find((item) => String(item[key]).toLowerCase() === value.toLowerCase())?.total);
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/70 px-4 py-8">
      <section role="dialog" aria-modal="true" aria-label={title} className="animate-enter max-h-[88vh] w-full max-w-2xl overflow-auto rounded-lg border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-brand-panel">
        <header className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-brand-panel">
          <h2 className="text-sm font-semibold">{title}</h2>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-md border border-slate-200 dark:border-slate-800" title="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="p-4">{children}</div>
      </section>
    </div>
  );
}

function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="fixed right-4 top-4 z-[60] grid gap-2" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-md border px-4 py-3 text-sm font-semibold shadow-lg ${
            toast.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
              : toast.type === 'info'
                ? 'border-sky-500/30 bg-sky-50 text-sky-800 dark:bg-sky-950 dark:text-sky-200'
                : 'border-red-500/30 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200'
          }`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}

function Spinner({ label = 'Cargando' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-gold border-t-transparent" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function SkeletonRows({ columns }: { columns: number }) {
  return (
    <>
      {Array.from({ length: 6 }, (_, row) => (
        <tr key={row} className="border-b border-slate-100 dark:border-slate-800/70">
          {Array.from({ length: columns }, (_, column) => (
            <td key={column} className="py-3 pr-3">
              <div className="h-4 w-full max-w-36 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center dark:border-slate-700 dark:bg-[#090b18]">
      <SearchX className="h-10 w-10 text-brand-gold" />
      <h3 className="mt-4 text-base font-semibold">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

function SystemPage({
  code,
  title,
  description,
  icon: Icon,
  action
}: {
  code: string;
  title: string;
  description: string;
  icon: typeof AlertTriangle;
  action: ReactNode;
}) {
  return (
    <section className="grid min-h-[62vh] place-items-center rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-brand-panel">
      <div>
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-lg bg-brand-gold/15 text-brand-gold">
          <Icon className="h-8 w-8" />
        </div>
        <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-brand-gold">{code}</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-normal">{title}</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm text-slate-500 dark:text-slate-400">{description}</p>
        <div className="mt-6">{action}</div>
      </div>
    </section>
  );
}

function PreferencesModal({
  preferences,
  setPreferences,
  onClose,
  setView
}: {
  preferences: UserPreferences;
  setPreferences: (value: UserPreferences) => void;
  onClose: () => void;
  setView: (view: ViewKey) => void;
}) {
  const shortcuts = [
    ['/', 'Enfocar busqueda global'],
    ['g d', 'Dashboard'],
    ['g u', 'Usuarios'],
    ['g a', 'Alertas'],
    ['g i', 'Incidentes'],
    ['g r', 'Reportes'],
    ['g l', 'Laboratorio'],
    ['?', 'Preferencias y atajos']
  ];
  return (
    <Modal title="Preferencias del usuario" onClose={onClose}>
      <div className="grid gap-5">
        <div className="grid gap-3">
          {[
            ['compact', 'Modo compacto', 'Reduce espacios en tablas y paneles.'],
            ['reduceMotion', 'Reducir movimiento', 'Minimiza transiciones y animaciones.'],
            ['maintenance', 'Pantalla de mantenimiento', 'Activa vista de mantenimiento para operadores.']
          ].map(([key, label, description]) => (
            <label key={key} className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <span>
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block text-xs text-slate-500">{description}</span>
              </span>
              <input
                type="checkbox"
                checked={Boolean(preferences[key as keyof UserPreferences])}
                onChange={(event) => setPreferences({ ...preferences, [key]: event.target.checked })}
                className="h-5 w-5 accent-brand-gold"
              />
            </label>
          ))}
        </div>
        <div>
          <h3 className="text-sm font-semibold">Atajos de teclado</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {shortcuts.map(([keys, label]) => (
              <div key={keys} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-800">
                <span>{label}</span>
                <kbd className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold dark:bg-slate-800">{keys}</kbd>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Vistas del sistema</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              ['forbidden', '403'],
              ['notfound', '404'],
              ['servererror', '500'],
              ['maintenance', 'Mantenimiento']
            ].map(([view, label]) => (
              <button key={view} onClick={() => { setView(view as ViewKey); onClose(); }} className="rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-800">{label}</button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

function SplashScreen() {
  return (
    <div className="brand-orbit security-grid grid min-h-screen place-items-center px-6 text-white">
      <div className="text-center">
        <BrandLogo size="xl" className="justify-center" />
        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.28em] text-brand-gold">{BRAND.shortName}</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-normal sm:text-3xl">{BRAND.name}</h1>
        <p className="mt-2 text-sm text-slate-300">{BRAND.subtitle}</p>
        <div className="mx-auto mt-8 h-1 w-56 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-brand-gold" />
        </div>
      </div>
    </div>
  );
}

function LoginScreen({ onLogin, toast }: { onLogin: (token: string, user: AuthProfile) => void; toast: (type: Toast['type'], message: string) => void }) {
  const [email, setEmail] = useState('anthony.montaggioni@incorp.local');
  const [password, setPassword] = useState('Golazo2901.');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.includes('@') || password.length < 8) {
      toast('error', 'Introduce un correo valido y una contrasena de al menos 8 caracteres.');
      return;
    }
    setLoading(true);
    try {
      const response = await apiRequest<{ accessToken: string; user: AuthProfile }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      onLogin(response.accessToken, response.user);
      toast('success', 'Sesion iniciada correctamente.');
    } catch (error) {
      toast('error', error instanceof Error ? error.message : 'No se pudo iniciar sesion.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="brand-orbit security-grid flex min-h-screen items-center justify-center px-4 py-10 text-white">
      <div className="w-full max-w-5xl overflow-hidden rounded-lg border border-white/10 bg-[#080b18]/88 shadow-2xl backdrop-blur">
        <div className="grid lg:grid-cols-[1fr_420px]">
          <section className="flex min-h-[560px] flex-col justify-between p-6 sm:p-10">
            <div>
              <BrandLogo size="xl" />
              <p className="mt-8 text-sm font-semibold uppercase tracking-[0.28em] text-brand-gold">{BRAND.shortName}</p>
              <h1 className="mt-3 max-w-2xl text-3xl font-semibold tracking-normal sm:text-5xl">{BRAND.name}</h1>
              <p className="mt-4 max-w-xl text-base text-slate-300">{BRAND.subtitle}</p>
              <p className="mt-8 max-w-xl text-sm leading-6 text-slate-300">
                Bienvenido al entorno corporativo de monitoreo, auditoria de accesos, gestion de incidentes y revision de eventos.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['JWT', 'Sesion protegida'],
                ['SOC', 'Eventos en vivo'],
                ['IAM', 'Permisos validados']
              ].map(([label, text]) => (
                <div key={label} className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <p className="text-sm font-semibold text-brand-gold">{label}</p>
                  <p className="mt-1 text-xs text-slate-300">{text}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="border-t border-white/10 bg-white p-6 text-slate-950 dark:bg-[#111521] dark:text-white lg:border-l lg:border-t-0">
            <div className="mb-8 flex flex-col items-center text-center">
              <BrandLogo size="lg" />
              <h2 className="mt-5 text-xl font-semibold tracking-normal">Acceso seguro</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Autenticacion corporativa del Centro de Operaciones.</p>
            </div>
            <form className="space-y-4" onSubmit={submit}>
              <label className="block">
                <span className="text-sm font-semibold">Correo corporativo</span>
                <span className="mt-2 flex h-11 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 dark:border-slate-800 dark:bg-[#090b18]">
                  <ShieldCheck className="h-4 w-4 text-brand-gold" />
                  <input value={email} onChange={(event) => setEmail(event.target.value)} className="w-full bg-transparent text-sm outline-none" />
                </span>
              </label>
              <label className="block">
                <span className="text-sm font-semibold">Contrasena</span>
                <span className="mt-2 flex h-11 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 dark:border-slate-800 dark:bg-[#090b18]">
                  <KeyRound className="h-4 w-4 text-brand-gold" />
                  <input value={password} onChange={(event) => setPassword(event.target.value)} className="w-full bg-transparent text-sm outline-none" type={showPassword ? 'text' : 'password'} />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} title="Mostrar u ocultar contrasena">
                    <Eye className="h-4 w-4 text-slate-400" />
                  </button>
                </span>
              </label>
              <button disabled={loading} className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-navy text-sm font-semibold text-white shadow-lg shadow-brand-navy/25 ring-1 ring-brand-gold/30 disabled:opacity-60 dark:bg-brand-gold dark:text-brand-navy">
                <LogIn className="h-4 w-4" />
                {loading ? 'Validando...' : 'Iniciar sesion'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}

function OnboardingWizard({ token, profile, onComplete, toast }: { token: string; profile: AuthProfile; onComplete: (profile: AuthProfile) => void; toast: (type: Toast['type'], message: string) => void }) {
  const [currentPassword, setCurrentPassword] = useState('Golazo2901.');
  const [newPassword, setNewPassword] = useState('');
  const [recoveryQuestion, setRecoveryQuestion] = useState('Nombre de mi centro de operaciones');
  const [recoveryAnswer, setRecoveryAnswer] = useState('INCORP SOC');
  const [profileConfirmed, setProfileConfirmed] = useState(false);
  const [policiesAccepted, setPoliciesAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (newPassword.length < 10) {
      toast('error', 'La nueva contrasena debe tener al menos 10 caracteres.');
      return;
    }
    if (!profileConfirmed || !policiesAccepted) {
      toast('error', 'Confirma tu perfil y acepta las politicas internas.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword })
      }, token);
      const result = await apiRequest<{ user: AuthProfile }>('/auth/complete-onboarding', {
        method: 'POST',
        body: JSON.stringify({ recoveryQuestion, recoveryAnswer, profileConfirmed, policiesAccepted })
      }, token);
      onComplete(result.user);
      toast('success', 'Primer inicio completado. Bienvenido al SOC.');
    } catch (error) {
      toast('error', error instanceof Error ? error.message : 'No se pudo completar el primer inicio.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="brand-orbit security-grid min-h-screen px-4 py-8 text-white">
      <form onSubmit={submit} className="mx-auto grid max-w-5xl gap-5 rounded-lg border border-white/10 bg-[#080b18]/90 p-5 shadow-2xl backdrop-blur lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-lg border border-white/10 bg-white/5 p-5">
          <BrandLogo size="lg" />
          <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-brand-gold">Primer inicio obligatorio</p>
          <h1 className="mt-2 text-2xl font-semibold">Bienvenido, {profile.name}.</h1>
          <p className="mt-2 text-sm text-slate-300">{profile.role} - {profile.department}</p>
          <div className="mt-5 grid gap-2 text-sm text-slate-200">
            <span>{profile.company}</span>
            <span>{profile.country}</span>
            <span>Nivel de acceso: {profile.accessLevel}</span>
            <span>Cuenta verificada: Si</span>
          </div>
        </section>
        <section className="grid gap-4 rounded-lg bg-white p-5 text-slate-950 dark:bg-[#111521] dark:text-white">
          <label className="block">
            <span className="text-sm font-semibold">Contrasena temporal actual</span>
            <input value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} type="password" className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-800 dark:bg-[#090b18]" />
          </label>
          <label className="block">
            <span className="text-sm font-semibold">Nueva contrasena corporativa</span>
            <input value={newPassword} onChange={(event) => setNewPassword(event.target.value)} type="password" className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-800 dark:bg-[#090b18]" placeholder="Minimo 10 caracteres, mayuscula, numero y simbolo" />
          </label>
          <label className="block">
            <span className="text-sm font-semibold">Pregunta de recuperacion simulada</span>
            <input value={recoveryQuestion} onChange={(event) => setRecoveryQuestion(event.target.value)} className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-800 dark:bg-[#090b18]" />
          </label>
          <label className="block">
            <span className="text-sm font-semibold">Respuesta de recuperacion simulada</span>
            <input value={recoveryAnswer} onChange={(event) => setRecoveryAnswer(event.target.value)} className="mt-2 h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-800 dark:bg-[#090b18]" />
          </label>
          <label className="flex items-center gap-3 rounded-md border border-slate-200 p-3 text-sm dark:border-slate-800">
            <input type="checkbox" checked={profileConfirmed} onChange={(event) => setProfileConfirmed(event.target.checked)} className="h-5 w-5 accent-brand-gold" />
            Confirmo que mis datos de perfil corporativo son correctos.
          </label>
          <label className="flex items-center gap-3 rounded-md border border-slate-200 p-3 text-sm dark:border-slate-800">
            <input type="checkbox" checked={policiesAccepted} onChange={(event) => setPoliciesAccepted(event.target.checked)} className="h-5 w-5 accent-brand-gold" />
            Acepto las politicas internas de monitoreo, auditoria y uso aceptable.
          </label>
          <button disabled={submitting} className="h-11 rounded-md bg-brand-navy text-sm font-semibold text-white disabled:opacity-60 dark:bg-brand-gold dark:text-brand-navy">
            {submitting ? 'Configurando cuenta...' : 'Completar primer inicio'}
          </button>
        </section>
      </form>
    </div>
  );
}

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-brand-panel">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-slate-950 dark:text-white">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function ResourceForm({
  fields,
  initial,
  onSubmit,
  submitting
}: {
  fields: Field[];
  initial: AnyRow;
  onSubmit: (values: AnyRow) => void;
  submitting: boolean;
}) {
  const [values, setValues] = useState<AnyRow>(() => ({ ...initial }));
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    fields.forEach((field) => {
      if (field.required && (values[field.name] === undefined || values[field.name] === '')) {
        nextErrors[field.name] = `${field.label} es obligatorio.`;
      }
    });
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length) onSubmit(values);
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const common = 'mt-1 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-gold dark:border-slate-800 dark:bg-[#090b18]';
        const value = values[field.name] ?? '';
        return (
          <label key={field.name} className={field.type === 'textarea' ? 'sm:col-span-2' : ''}>
            <span className="text-sm font-semibold">{field.label}{field.required ? ' *' : ''}</span>
            {field.type === 'select' ? (
              <select className={common} value={String(value)} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}>
                <option value="">Seleccionar</option>
                {field.options?.map((option) => <option key={String(option.value)} value={String(option.value)}>{option.label}</option>)}
              </select>
            ) : field.type === 'textarea' ? (
              <textarea className={common} rows={4} value={String(value)} onChange={(event) => setValues({ ...values, [field.name]: event.target.value })} />
            ) : field.type === 'checkbox' ? (
              <input className="mt-3 h-5 w-5 accent-brand-gold" type="checkbox" checked={Boolean(value)} onChange={(event) => setValues({ ...values, [field.name]: event.target.checked })} />
            ) : (
              <input className={common} type={field.type ?? 'text'} value={String(value)} onChange={(event) => setValues({ ...values, [field.name]: field.type === 'number' ? Number(event.target.value) : event.target.value })} />
            )}
            {errors[field.name] ? <span className="mt-1 block text-xs text-red-500">{errors[field.name]}</span> : null}
          </label>
        );
      })}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button disabled={submitting} className="rounded-md bg-brand-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 dark:bg-brand-gold dark:text-brand-navy">
          {submitting ? 'Guardando...' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}

function ResourcePage({
  config,
  token,
  globalSearch,
  helpers
}: {
  config: ResourceConfig;
  token: string;
  globalSearch: string;
  helpers: Pick<ResourceHelpers, 'toast' | 'openInfo'>;
}) {
  const [rows, setRows] = useState<AnyRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Record<string, string>>({});
  const [sortBy, setSortBy] = useState(config.columns.find((column) => column.sortable)?.key ?? 'createdAt');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC');
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; row?: AnyRow } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AnyRow | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; row: AnyRow } | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const activeSearch = globalSearch || search;

  async function request<T>(path: string, options?: RequestInit) {
    return apiRequest<T>(path, options, token);
  }

  async function load() {
    setLoading(true);
    try {
      const qs = queryString({ page, limit: API_QUERY_LIMIT, search: activeSearch, sortBy, sortOrder, ...filter });
      const result = await request<PageResult<AnyRow>>(`${config.endpoint}${qs}`);
      setRows(result.items);
      setTotal(result.total);
    } catch (error) {
      helpers.toast('error', error instanceof Error ? error.message : 'No se pudieron cargar datos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [page, activeSearch, sortBy, sortOrder, JSON.stringify(filter), config.endpoint]);

  useEffect(() => {
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', close);
    };
  }, []);

  function sort(column: Column) {
    if (!column.sortable) return;
    if (sortBy === column.key) setSortOrder((current) => (current === 'ASC' ? 'DESC' : 'ASC'));
    else {
      setSortBy(column.key);
      setSortOrder('ASC');
    }
  }

  async function submit(values: AnyRow, mode: 'create' | 'edit', id?: string) {
    setSubmitting(true);
    try {
      const activeFields = mode === 'edit' && config.editFields ? config.editFields : config.fields;
      const scopedValues = activeFields.reduce<AnyRow>((acc, field) => {
        acc[field.name] = values[field.name];
        return acc;
      }, {});
      const payload = config.transformSubmit ? config.transformSubmit(scopedValues, mode) : scopedValues;
      await request(mode === 'create' ? config.endpoint : `${config.endpoint}/${id}`, {
        method: mode === 'create' ? 'POST' : 'PATCH',
        body: JSON.stringify(payload)
      });
      helpers.toast('success', mode === 'create' ? 'Registro creado.' : 'Registro actualizado.');
      setModal(null);
      await load();
    } catch (error) {
      helpers.toast('error', error instanceof Error ? error.message : 'No se pudo guardar.');
    } finally {
      setSubmitting(false);
    }
  }

  async function remove(row: AnyRow) {
    try {
      await request(`${config.endpoint}/${row.id}`, { method: 'DELETE' });
      helpers.toast('success', 'Registro eliminado.');
      setConfirmDelete(null);
      await load();
    } catch (error) {
      helpers.toast('error', error instanceof Error ? error.message : 'No se pudo eliminar.');
    }
  }

  const resourceHelpers: ResourceHelpers = {
    edit: (row) => setModal({ mode: 'edit', row }),
    remove: (row) => setConfirmDelete(row),
    refresh: load,
    request,
    toast: helpers.toast,
    openInfo: helpers.openInfo
  };
  const totalPages = Math.max(1, Math.ceil(total / API_QUERY_LIMIT));

  return (
    <Panel
      title={config.title}
      action={
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void load()} className="flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold dark:border-slate-800">
            <RefreshCw className="h-4 w-4" /> Actualizar
          </button>
          <button onClick={() => exportCsv(`${config.key}.csv`, rows)} className="flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold dark:border-slate-800">
            <Download className="h-4 w-4" /> Excel
          </button>
          <button onClick={() => setModal({ mode: 'create' })} className="flex h-9 items-center gap-2 rounded-md bg-brand-navy px-3 text-sm font-semibold text-white dark:bg-brand-gold dark:text-brand-navy">
            <Plus className="h-4 w-4" /> Nuevo
          </button>
        </div>
      }
    >
      <div className="mb-4 grid gap-2 md:grid-cols-[1fr_auto]">
        <input
          value={search}
          onChange={(event) => {
            setPage(1);
            setSearch(event.target.value);
          }}
          className="h-10 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-brand-gold dark:border-slate-800 dark:bg-[#090b18]"
          placeholder="Busqueda en tiempo real"
        />
        <div className="flex flex-wrap gap-2">
          {config.filters?.map((field) => (
            <select
              key={field.name}
              value={filter[field.name] ?? ''}
              onChange={(event) => {
                setPage(1);
                setFilter({ ...filter, [field.name]: event.target.value });
              }}
              className="h-10 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-800 dark:bg-[#090b18]"
            >
              <option value="">{field.label}</option>
              {field.options?.map((option) => <option key={String(option.value)} value={String(option.value)}>{option.label}</option>)}
            </select>
          ))}
        </div>
      </div>

      <div className="relative overflow-x-auto thin-scrollbar">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="text-xs uppercase text-slate-500">
            <tr className="border-b border-slate-200 dark:border-slate-800">
              {config.columns.map((column) => (
                <th key={column.key} className="py-3">
                  <button onClick={() => sort(column)} className={column.sortable ? 'font-semibold hover:text-brand-gold' : 'cursor-default'} type="button">
                    {column.label}{sortBy === column.key ? ` ${sortOrder === 'ASC' ? '↑' : '↓'}` : ''}
                  </button>
                </th>
              ))}
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonRows columns={config.columns.length + 1} />
            ) : rows.length ? rows.map((row) => (
              <tr
                key={row.id}
                onContextMenu={(event) => {
                  event.preventDefault();
                  setContextMenu({ x: event.clientX, y: event.clientY, row });
                }}
                className="border-b border-slate-100 transition hover:bg-slate-50 dark:border-slate-800/70 dark:hover:bg-slate-900/50"
              >
                {config.columns.map((column) => <td key={column.key} className="py-3 pr-3">{column.render ? column.render(row) : String(row[column.key] ?? '')}</td>)}
                <td>
                  <div className="flex flex-wrap gap-2">
                    {config.rowActions?.(row, resourceHelpers)}
                    <button onClick={() => setModal({ mode: 'edit', row })} className="grid h-8 w-8 place-items-center rounded-md border border-slate-200 dark:border-slate-800" title="Editar">
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={(event) => {
                        const rect = event.currentTarget.getBoundingClientRect();
                        setContextMenu({ x: rect.left, y: rect.bottom + 4, row });
                      }}
                      className="grid h-8 w-8 place-items-center rounded-md border border-slate-200 dark:border-slate-800"
                      title="Menu contextual"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button onClick={() => setConfirmDelete(row)} className="grid h-8 w-8 place-items-center rounded-md border border-red-200 text-red-600 dark:border-red-900" title="Eliminar">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td className="py-8" colSpan={config.columns.length + 1}>
                  <EmptyState
                    title="No hay registros para mostrar"
                    description="Ajusta la busqueda o crea un nuevo registro para continuar la operacion."
                    action={<button onClick={() => setModal({ mode: 'create' })} className="rounded-md bg-brand-navy px-4 py-2 text-sm font-semibold text-white dark:bg-brand-gold dark:text-brand-navy">Crear registro</button>}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {contextMenu ? (
          <div
            className="fixed z-50 w-52 rounded-lg border border-slate-200 bg-white p-1 text-sm shadow-2xl dark:border-slate-800 dark:bg-[#090b18]"
            style={{ left: contextMenu.x, top: contextMenu.y }}
            role="menu"
          >
            <button onClick={() => setModal({ mode: 'edit', row: contextMenu.row })} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800" role="menuitem">
              <Edit3 className="h-4 w-4" /> Editar
            </button>
            <button onClick={() => exportCsv(`${config.key}-fila.csv`, [contextMenu.row])} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800" role="menuitem">
              <Download className="h-4 w-4" /> Exportar fila
            </button>
            <button onClick={() => setConfirmDelete(contextMenu.row)} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40" role="menuitem">
              <Trash2 className="h-4 w-4" /> Eliminar
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 text-sm">
        <span>{total} registros</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-md border border-slate-200 px-3 py-2 disabled:opacity-50 dark:border-slate-800">Anterior</button>
          <span>Pagina {page} de {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-md border border-slate-200 px-3 py-2 disabled:opacity-50 dark:border-slate-800">Siguiente</button>
        </div>
      </div>

      {modal ? (
        <Modal title={modal.mode === 'create' ? `Nuevo registro - ${config.title}` : `Editar registro - ${config.title}`} onClose={() => setModal(null)}>
          <ResourceForm
            fields={modal.mode === 'edit' && config.editFields ? config.editFields : config.fields}
            initial={{ ...config.initialValues, ...modal.row, hiredAt: normalizeDate(modal.row?.hiredAt), permissions: Array.isArray(modal.row?.permissions) ? modal.row.permissions.join(', ') : modal.row?.permissions }}
            submitting={submitting}
            onSubmit={(values) => submit(values, modal.mode, modal.row?.id)}
          />
        </Modal>
      ) : null}

      {confirmDelete ? (
        <Modal title="Confirmar eliminacion" onClose={() => setConfirmDelete(null)}>
          <p className="text-sm text-slate-600 dark:text-slate-300">Esta accion eliminara el registro de la base de datos.</p>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={() => setConfirmDelete(null)} className="rounded-md border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-800">Cancelar</button>
            <button onClick={() => remove(confirmDelete)} className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white">Eliminar</button>
          </div>
        </Modal>
      ) : null}
    </Panel>
  );
}

function Dashboard({ token, setView, toast }: { token: string; setView: (view: ViewKey) => void; toast: (type: Toast['type'], message: string) => void }) {
  const [employeeMetrics, setEmployeeMetrics] = useState<any>({});
  const [accessMetrics, setAccessMetrics] = useState<any>({});
  const [alertMetrics, setAlertMetrics] = useState<any>({});
  const [incidentMetrics, setIncidentMetrics] = useState<any>({});
  const [deviceMetrics, setDeviceMetrics] = useState<any>({});
  const [recentLogs, setRecentLogs] = useState<AuditLog[]>([]);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [liveEvents, setLiveEvents] = useState<RealtimeEvent[]>([]);

  async function load() {
    setLoadingDashboard(true);
    try {
      const [employees, access, alerts, incidents, devices, logs] = await Promise.all([
        apiRequest<any>('/employees/metrics', {}, token),
        apiRequest<any>('/access-events/metrics', {}, token),
        apiRequest<any>('/alerts/metrics', {}, token),
        apiRequest<any>('/incidents/metrics', {}, token),
        apiRequest<any>('/devices/metrics', {}, token),
        apiRequest<AuditLog[]>('/audit-logs/recent', {}, token)
      ]);
      setEmployeeMetrics(employees);
      setAccessMetrics(access);
      setAlertMetrics(alerts);
      setIncidentMetrics(incidents);
      setDeviceMetrics(devices);
      setRecentLogs(logs);
    } catch (error) {
      toast('error', error instanceof Error ? error.message : 'No se pudo actualizar el dashboard.');
    } finally {
      setLoadingDashboard(false);
    }
  }

  useEffect(() => {
    void load();
    const timer = window.setInterval(load, 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const source = new EventSource(`${API_URL}/simulator/stream?token=${encodeURIComponent(token)}`);
    const handleRealtimeEvent = (event: Event) => {
      const realtime = JSON.parse((event as MessageEvent).data) as RealtimeEvent;
      setLiveEvents((current) => [realtime, ...current].slice(0, 30));
      void load();
      if (realtime.severity === 'critical') toast('error', realtime.title);
      else if (realtime.severity === 'high') toast('info', realtime.title);
    };
    source.onopen = () => setStreamStatus('connected');
    source.onerror = () => setStreamStatus('disconnected');
    source.onmessage = handleRealtimeEvent;
    const eventTypes: RealtimeEvent['type'][] = [
      'access.created',
      'auth.failed',
      'employee.connected',
      'employee.blocked',
      'alert.created',
      'incident.created',
      'status.changed',
      'log.created'
    ];
    eventTypes.forEach((type) => {
      source.addEventListener(type, handleRealtimeEvent);
    });
    return () => source.close();
  }, [token]);

  const buildingData = (accessMetrics.byBuilding ?? []).map((item: any) => ({ ...item, total: toNumber(item.total) }));
  const departmentData = (employeeMetrics.byDepartment ?? []).slice(0, 10).map((item: any) => ({ name: item.department, total: toNumber(item.total) }));
  const alertSeverityData = (alertMetrics.byPriority ?? []).map((item: any) => ({ name: item.priority, total: toNumber(item.total) }));
  const incidentPriorityData = (incidentMetrics.byPriority ?? []).map((item: any) => ({ name: item.priority, total: toNumber(item.total) }));
  const hourData = Array.from({ length: 24 }, (_, hour) => {
    const match = (accessMetrics.byHour ?? []).find((item: any) => toNumber(item.hour) === hour);
    return { hour: `${String(hour).padStart(2, '0')}:00`, total: toNumber(match?.total), denied: toNumber(match?.denied) };
  });
  const zoneData = (accessMetrics.byZone ?? []).slice(0, 12).map((item: any) => ({ ...item, total: toNumber(item.total) }));
  const heatmap = accessMetrics.heatmap ?? [];
  const heatBuildings = [...new Set((heatmap as any[]).map((item) => String(item.building)))].slice(0, 8);
  const heatHours = [0, 3, 6, 9, 12, 15, 18, 21];
  const maxHeat = Math.max(1, ...heatmap.map((item: any) => toNumber(item.total)));
  const deviceTypeStatus = deviceMetrics.byTypeStatus ?? [];
  const deviceStatusData = (deviceMetrics.byStatus ?? []).map((item: any) => ({ name: item.status, total: toNumber(item.total) }));
  const healthyDevices = totalBy(deviceMetrics.byStatus, 'status', 'healthy');
  const offlineDevices = totalBy(deviceMetrics.byStatus, 'status', 'offline');
  const cameraRows = deviceTypeStatus.filter((item: any) => String(item.type).toLowerCase().includes('camara') || String(item.type).toLowerCase().includes('cctv'));
  const serverRows = deviceTypeStatus.filter((item: any) => String(item.type).toLowerCase().includes('servidor'));
  const camerasTotal = cameraRows.reduce((sum: number, item: any) => sum + toNumber(item.total), 0);
  const camerasOffline = cameraRows.filter((item: any) => item.status === 'offline' || item.status === 'quarantined').reduce((sum: number, item: any) => sum + toNumber(item.total), 0);
  const serversTotal = serverRows.reduce((sum: number, item: any) => sum + toNumber(item.total), 0);
  const serversAtRisk = serverRows.filter((item: any) => item.status !== 'healthy').reduce((sum: number, item: any) => sum + toNumber(item.total), 0);
  const criticalAlerts = toNumber(alertMetrics.critical);
  const openIncidents = toNumber(incidentMetrics.open);
  const riskScore = Math.min(100, Math.round(criticalAlerts * 12 + openIncidents * 4 + toNumber(employeeMetrics.blocked) * 6 + toNumber(accessMetrics.failed) / 40));
  const riskTone = riskScore >= 75 ? 'text-red-500' : riskScore >= 45 ? 'text-amber-500' : 'text-emerald-500';
  const chartColors = ['#D7B648', '#38bdf8', '#22c55e', '#f97316', '#ef4444', '#a78bfa', '#14b8a6', '#f43f5e'];
  const severityClass: Record<RealtimeEvent['severity'], string> = {
    info: 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300',
    low: 'border-sky-300 text-sky-700 dark:border-sky-900 dark:text-sky-300',
    medium: 'border-amber-300 text-amber-700 dark:border-amber-900 dark:text-amber-300',
    high: 'border-orange-300 text-orange-700 dark:border-orange-900 dark:text-orange-300',
    critical: 'border-red-400 text-red-700 dark:border-red-900 dark:text-red-300'
  };
  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-lg border border-brand-gold/30 brand-orbit p-5 text-white shadow-soft">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <BrandLogo size="lg" />
            <div>
              <p className="text-sm font-semibold text-brand-gold">{BRAND.shortName} SOC</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-normal">Bienvenido, Anthony Montaggioni.</h2>
              <p className="mt-2 text-sm text-slate-300">Tecnico Junior de Ciberseguridad - Centro de Operaciones de Seguridad (SOC)</p>
              <p className="mt-1 text-xs text-slate-400">INCORP - Empresa de Servicios de Seguridad - Republica Dominicana</p>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <span className={`inline-flex h-10 items-center gap-2 rounded-md border border-white/15 bg-white/10 px-3 text-sm font-semibold ${streamStatus === 'connected' ? 'text-emerald-200' : streamStatus === 'connecting' ? 'text-amber-200' : 'text-red-200'}`}>
              <span className={`h-2.5 w-2.5 rounded-full ${streamStatus === 'connected' ? 'bg-emerald-400' : streamStatus === 'connecting' ? 'bg-amber-400' : 'bg-red-400'}`} />
              SSE {streamStatus === 'connected' ? 'en vivo' : streamStatus === 'connecting' ? 'conectando' : 'desconectado'}
            </span>
            <span className="inline-flex h-10 items-center gap-2 rounded-md border border-white/15 bg-white/10 px-3 text-sm font-semibold">
              <Activity className={`h-4 w-4 ${riskTone}`} /> Riesgo {riskScore}/100
            </span>
            <button onClick={() => void load()} className="flex h-10 items-center justify-center gap-2 rounded-md border border-white/15 bg-white/10 px-3 text-sm font-semibold">
              {loadingDashboard ? <Spinner label="Sincronizando" /> : <><RefreshCw className="h-4 w-4" /> Sincronizar ahora</>}
            </button>
          </div>
        </div>
      </section>

      {loadingDashboard && !recentLogs.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />)}
        </div>
      ) : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard onClick={() => setView('users')} label="Usuarios activos" value={employeeMetrics.active ?? 0} delta={`${employeeMetrics.total ?? 0} empleados`} icon={Users} tone="bg-brand-gold/15 text-brand-gold" />
        <MetricCard onClick={() => setView('users')} label="Usuarios conectados" value={employeeMetrics.connected ?? 0} delta="sesiones actuales" icon={Wifi} tone="bg-cyan-500/15 text-cyan-500" />
        <MetricCard onClick={() => setView('users')} label="Usuarios bloqueados" value={employeeMetrics.blocked ?? 0} delta="requieren validacion" icon={Lock} tone="bg-red-500/15 text-red-500" />
        <MetricCard onClick={() => setView('alerts')} label="Alertas criticas" value={criticalAlerts} delta={`${alertMetrics.open ?? 0} activas`} icon={ShieldAlert} tone="bg-red-500/15 text-red-500" />
        <MetricCard onClick={() => setView('access')} label="Accesos hoy" value={accessMetrics.today ?? 0} delta={`${accessMetrics.outsideHours ?? 0} fuera de horario`} icon={LogIn} tone="bg-emerald-500/15 text-emerald-500" />
        <MetricCard onClick={() => setView('incidents')} label="Incidentes abiertos" value={openIncidents} delta={`${incidentMetrics.inProgress ?? 0} en progreso`} icon={AlertTriangle} tone="bg-amber-500/15 text-amber-500" />
        <MetricCard onClick={() => setView('devices')} label="Servidores en riesgo" value={serversAtRisk} delta={`${serversTotal} servidores`} icon={Server} tone="bg-orange-500/15 text-orange-500" />
        <MetricCard onClick={() => setView('devices')} label="Camaras fuera de linea" value={camerasOffline} delta={`${camerasTotal} camaras`} icon={Camera} tone="bg-sky-500/15 text-sky-500" />
      </div>}

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Panel title="Actividad por hora">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.18} />
                <XAxis dataKey="hour" tick={{ fontSize: 11 }} interval={2} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="total" name="Accesos" stroke="#D7B648" fill="#D7B648" fillOpacity={0.25} />
                <Area type="monotone" dataKey="denied" name="Denegados" stroke="#ef4444" fill="#ef4444" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Estado general del sistema">
          <div className="grid gap-3">
            {[
              ['Red simulada', `${Math.max(0, 100 - Math.round(offlineDevices / Math.max(1, deviceMetrics.total ?? 1) * 100))}% operativa`, Network, 'text-emerald-500', 'devices'],
              ['Servidores', serversAtRisk ? `${serversAtRisk} en riesgo` : 'Saludables', Server, serversAtRisk ? 'text-amber-500' : 'text-emerald-500', 'devices'],
              ['Camaras', camerasOffline ? `${camerasOffline} sin servicio` : 'Operativas', Camera, camerasOffline ? 'text-red-500' : 'text-emerald-500', 'devices'],
              ['Edificios monitoreados', buildingData.length, Building2, 'text-brand-gold', 'access']
            ].map(([label, value, Icon, tone, view]) => (
              <button key={String(label)} onClick={() => setView(view as ViewKey)} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-left dark:border-slate-800">
                <div><p className="text-sm font-semibold">{label as string}</p><p className="text-xs text-slate-500 dark:text-slate-400">Abrir modulo relacionado</p></div>
                <div className="flex items-center gap-3"><span className="font-semibold">{String(value)}</span><Icon className={`h-5 w-5 ${tone as string}`} /></div>
              </button>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Accesos por edificio">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={buildingData.slice(0, 12)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.18} />
                <XAxis dataKey="building" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="total" fill="#D7B648" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Distribucion por departamentos">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={departmentData} dataKey="total" nameKey="name" innerRadius={45} outerRadius={82} paddingAngle={2}>
                  {departmentData.map((entry: any, index: number) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Alertas e incidentes">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...alertSeverityData.map((item: any) => ({ name: `Alerta ${item.name}`, total: item.total })), ...incidentPriorityData.map((item: any) => ({ name: `Incidente ${item.name}`, total: item.total }))]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.18} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={70} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="total" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Panel title="Mapa operativo de edificios">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {buildingData.slice(0, 20).map((building: any, index: number) => {
              const total = toNumber(building.total);
              const risk = total > Math.max(1, accessMetrics.granted ?? 0) / Math.max(1, buildingData.length) ? 'Elevado' : 'Normal';
              return (
                <button key={building.building} onClick={() => setView('access')} className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-brand-gold dark:border-slate-800 dark:bg-[#090b18]">
                  <div className="absolute right-2 top-2 text-slate-300 dark:text-slate-700"><MapPinned className="h-7 w-7" /></div>
                  <p className="text-sm font-semibold">{building.building}</p>
                  <p className="mt-1 text-xs text-slate-500">{total} accesos registrados</p>
                  <div className="mt-4 h-2 rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className={`h-2 rounded-full ${risk === 'Elevado' ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, 20 + index * 4)}%` }} />
                  </div>
                  <p className="mt-2 text-xs font-semibold">{risk}</p>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel title="Heatmap de actividad">
          <div className="overflow-x-auto thin-scrollbar">
            <div className="grid min-w-[560px] gap-2" style={{ gridTemplateColumns: `120px repeat(${heatHours.length}, minmax(42px, 1fr))` }}>
              <span className="text-xs font-semibold text-slate-500">Edificio</span>
              {heatHours.map((hour) => <span key={hour} className="text-center text-xs font-semibold text-slate-500">{String(hour).padStart(2, '0')}</span>)}
              {heatBuildings.map((building) => (
                <div key={building} className="contents">
                  <button key={`${building}-label`} onClick={() => setView('access')} className="truncate text-left text-xs font-semibold">{building}</button>
                  {heatHours.map((hour) => {
                    const total = toNumber((heatmap as any[]).find((item) => String(item.building) === building && toNumber(item.hour) === hour)?.total);
                    const opacity = Math.max(0.08, total / maxHeat);
                    return <button key={`${building}-${hour}`} title={`${building} ${hour}:00 - ${total} eventos`} onClick={() => setView('access')} className="heat-cell border border-brand-gold/10" style={{ backgroundColor: `rgba(215, 182, 72, ${opacity})` }} />;
                  })}
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.25fr]">
        <Panel title="Timeline y actividad en vivo">
          {liveEvents.length ? (
            <div className="max-h-96 space-y-2 overflow-auto pr-1 thin-scrollbar">
              {liveEvents.map((event) => (
                <button
                  key={event.id}
                  onClick={() => {
                    if (event.type.startsWith('alert')) setView('alerts');
                    else if (event.type.startsWith('incident')) setView('incidents');
                    else if (event.type.startsWith('access')) setView('access');
                    else if (event.type.startsWith('employee')) setView('users');
                    else setView('logs');
                  }}
                  className={`w-full rounded-md border p-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-900 ${severityClass[event.severity]}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{event.title}</p>
                      <p className="mt-1 truncate text-xs opacity-80">{event.message}</p>
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold uppercase">{event.severity}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px] opacity-80">
                    {event.employeeName ? <span>{event.employeeName}</span> : null}
                    {event.building ? <span>{event.building}</span> : null}
                    {event.zone ? <span>{event.zone}</span> : null}
                    <span>{dateTime.format(new Date(event.timestamp))}</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState title="Esperando eventos en vivo" description="El stream SSE mostrara accesos, alertas, incidentes, bloqueos y cambios de estado cuando el simulador emita actividad." />
          )}
        </Panel>

        <Panel title="Pulso operacional en tiempo real">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              ['Accesos nuevos', liveEvents.filter((event) => event.type === 'access.created').length, 'access'],
              ['Intentos fallidos', liveEvents.filter((event) => event.type === 'auth.failed').length, 'logs'],
              ['Usuarios conectados', liveEvents.filter((event) => event.type === 'employee.connected').length, 'users'],
              ['Bloqueos automaticos', liveEvents.filter((event) => event.type === 'employee.blocked').length, 'users'],
              ['Alertas generadas', liveEvents.filter((event) => event.type === 'alert.created').length, 'alerts'],
              ['Incidentes abiertos', liveEvents.filter((event) => event.type === 'incident.created').length, 'incidents'],
              ['Logs nuevos', liveEvents.filter((event) => event.type === 'log.created').length, 'logs'],
              ['Cambios de estado', liveEvents.filter((event) => event.type === 'status.changed').length, 'devices'],
              ['Riesgo actual', riskScore, 'alerts']
            ].map(([label, value, target]) => (
              <button key={String(label)} onClick={() => setView(target as ViewKey)} className="rounded-lg border border-slate-200 p-4 text-left transition hover:border-brand-gold dark:border-slate-800">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label as string}</p>
                <p className="mt-2 text-2xl font-semibold">{String(value)}</p>
              </button>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Estado de dispositivos">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={deviceStatusData} dataKey="total" nameKey="name" outerRadius={82}>
                  {deviceStatusData.map((entry: any, index: number) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <button onClick={() => setView('devices')} className="rounded-md border border-slate-200 p-2 text-left dark:border-slate-800">Saludables <strong className="block">{healthyDevices}</strong></button>
            <button onClick={() => setView('devices')} className="rounded-md border border-slate-200 p-2 text-left dark:border-slate-800">Offline <strong className="block">{offlineDevices}</strong></button>
          </div>
        </Panel>

        <Panel title="Zonas con mayor actividad">
          <div className="grid gap-2">
            {zoneData.map((zone: any) => (
              <button key={`${zone.building}-${zone.zone}`} onClick={() => setView('access')} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-left dark:border-slate-800">
                <span className="min-w-0"><span className="block truncate text-sm font-semibold">{zone.zone}</span><span className="block text-xs text-slate-500">{zone.building}</span></span>
                <span className="text-sm font-semibold">{zone.total}</span>
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Indicadores de riesgo">
          <div className="space-y-3">
            {[
              ['Riesgo promedio', `${Math.max(12, Math.round(riskScore * 0.62))}/100`, 'alerts'],
              ['Riesgo maximo', `${riskScore}/100`, 'alerts'],
              ['Usuarios con comportamiento inusual', Math.ceil(toNumber(accessMetrics.failed) / 18), 'users'],
              ['Cambios recientes de permisos', recentLogs.filter((log) => log.eventType.includes('permisos')).length, 'logs'],
              ['Rendimiento del analista', `${Math.max(70, 100 - openIncidents)}%`, 'incidents']
            ].map(([label, value, target]) => (
              <button key={String(label)} onClick={() => setView(target as ViewKey)} className="flex w-full items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-left dark:border-slate-800">
                <span className="text-sm font-semibold">{label as string}</span>
                <span className="text-sm text-slate-500">{String(value)}</span>
              </button>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Ultimos eventos">
          {recentLogs.length ? <div className="grid gap-2">
            {recentLogs.map((log) => (
              <button key={log.id} onClick={() => setView('logs')} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-left dark:border-slate-800">
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{log.eventType}</p><p className="truncate text-xs text-slate-500">{log.actor} - {log.ipAddress}</p></div>
                <StatusBadge value={log.result} />
              </button>
            ))}
          </div> : <EmptyState title="Sin eventos recientes" description="Cuando el simulador o los usuarios generen actividad, los eventos apareceran aqui." />}
        </Panel>

        <Panel title="Ultimos incidentes">
          {incidentMetrics.recent?.length ? <div className="grid gap-2">
            {incidentMetrics.recent.map((incident: Incident) => (
              <button key={incident.id} onClick={() => setView('incidents')} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-left dark:border-slate-800">
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{incident.title}</p><p className="truncate text-xs text-slate-500">{incident.assignedTo} - {dateTime.format(new Date(incident.updatedAt))}</p></div>
                <StatusBadge value={incident.priority} />
              </button>
            ))}
          </div> : <EmptyState title="Sin incidentes recientes" description="Los nuevos casos del simulador apareceran aqui para investigacion." />}
        </Panel>
      </div>
    </div>
  );
}

function ObjectiveProgress({ label, current, target }: { label: string; current: number; target: number }) {
  const percent = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
  return (
    <div className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="text-xs text-slate-500">{current}/{target}</span>
      </div>
      <div className="mt-3 h-2 rounded-full bg-slate-200 dark:bg-slate-800">
        <div className="h-2 rounded-full bg-brand-gold" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function TrainingScenarioCard({
  scenario,
  onStart,
  onComplete,
  busy
}: {
  scenario: TrainingScenario;
  onStart: (scenario: TrainingScenario) => void;
  onComplete: (scenario: TrainingScenario) => void;
  busy: boolean;
}) {
  return (
    <article className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#090b18]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge value={scenario.status} />
            <StatusBadge value={scenario.priority} />
            <span className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold dark:border-slate-800">Riesgo {scenario.risk}/5</span>
          </div>
          <h3 className="mt-3 text-base font-semibold">{scenario.title}</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{scenario.summary}</p>
        </div>
        <div className="flex gap-2">
          <button disabled={busy || scenario.status === 'completed'} onClick={() => onStart(scenario)} className="flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold disabled:opacity-50 dark:border-slate-800">
            <PlayCircle className="h-4 w-4" /> Iniciar
          </button>
          <button disabled={busy || scenario.status === 'completed'} onClick={() => onComplete(scenario)} className="flex h-9 items-center gap-2 rounded-md bg-brand-navy px-3 text-sm font-semibold text-white disabled:opacity-50 dark:bg-brand-gold dark:text-brand-navy">
            <CheckCircle2 className="h-4 w-4" /> Cerrar
          </button>
        </div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Objetivos</p>
          <div className="mt-2 grid gap-2">
            {scenario.objectives.map((objective) => <div key={objective} className="rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-800">{objective}</div>)}
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Evidencias simuladas</p>
          <div className="mt-2 grid gap-2">
            {scenario.evidences.map((evidence) => (
              <div key={evidence.label} className="rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-800">
                <span className="block text-xs text-slate-500">{evidence.label}</span>
                <strong>{evidence.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
      {scenario.feedback ? (
        <div className="mt-4 rounded-md border border-emerald-500/30 bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
          <p className="font-semibold">Retroalimentacion: {scenario.feedback.decision}</p>
          <p className="mt-1">{scenario.feedback.note}</p>
        </div>
      ) : null}
    </article>
  );
}

function TrainingLabPage({ token, toast }: { token: string; toast: (type: Toast['type'], message: string) => void }) {
  const [overview, setOverview] = useState<TrainingOverview | null>(null);
  const [loadingLab, setLoadingLab] = useState(true);
  const [busy, setBusy] = useState('');
  const [selectedScenarioId, setSelectedScenarioId] = useState('');
  const [decision, setDecision] = useState('Actividad normal documentada');
  const [note, setNote] = useState('Se revisaron horario, dispositivo, ubicacion y evidencias simuladas.');
  const [tutorGuidance, setTutorGuidance] = useState<string[]>([]);

  async function load() {
    setLoadingLab(true);
    try {
      const result = await apiRequest<TrainingOverview>('/training-lab/overview', {}, token);
      setOverview(result);
      if (!selectedScenarioId && result.scenarios[0]) setSelectedScenarioId(result.scenarios[0].id);
    } catch (error) {
      toast('error', error instanceof Error ? error.message : 'No se pudo cargar el laboratorio.');
    } finally {
      setLoadingLab(false);
    }
  }

  async function runAction(label: string, action: () => Promise<TrainingOverview>) {
    setBusy(label);
    try {
      const result = await action();
      setOverview(result);
      toast('success', label);
    } catch (error) {
      toast('error', error instanceof Error ? error.message : 'No se pudo completar la accion.');
    } finally {
      setBusy('');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const activeScenario = overview?.scenarios.find((scenario) => scenario.id === selectedScenarioId) ?? overview?.scenarios[0];
  const xpPercent = overview ? Math.min(100, Math.round((overview.profile.xp / Math.max(1, overview.profile.nextLevelXp)) * 100)) : 0;
  const chartData = overview ? [
    { name: 'Casos', total: overview.profile.casesResolved },
    { name: 'Alertas', total: overview.profile.alertsReviewed },
    { name: 'Accesos', total: Math.round(overview.profile.accessReviewed / 5) },
    { name: 'Horas', total: overview.profile.simulatedHours }
  ] : [];

  if (loadingLab && !overview) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => <div key={index} className="h-32 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />)}
      </div>
    );
  }

  if (!overview) {
    return <EmptyState title="Laboratorio no disponible" description="No se pudo obtener la jornada de entrenamiento. Reintenta cuando la API local este activa." action={<button onClick={() => void load()} className="rounded-md bg-brand-navy px-4 py-2 text-sm font-semibold text-white dark:bg-brand-gold dark:text-brand-navy">Reintentar</button>} />;
  }

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-lg border border-brand-gold/30 brand-orbit p-5 text-white shadow-soft">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex items-start gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg border border-brand-gold/40 bg-white/10">
              <GraduationCap className="h-8 w-8 text-brand-gold" />
            </div>
            <div>
              <p className="text-sm font-semibold text-brand-gold">INCORP Cybersecurity Training Laboratory</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-normal">Jornada {overview.day}: entrenamiento SOC defensivo</h2>
              <p className="mt-2 max-w-3xl text-sm text-slate-300">Escenarios ficticios, misiones diarias, academia interna, tutor de apoyo y progresion profesional para Anthony Montaggioni.</p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
                <span className="rounded-md border border-white/15 bg-white/10 px-3 py-2">{overview.campaign.title}</span>
                <span className="rounded-md border border-white/15 bg-white/10 px-3 py-2">{overview.story.chapter}</span>
                <span className="rounded-md border border-white/15 bg-white/10 px-3 py-2">Modo {overview.profile.difficultyMode}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button disabled={Boolean(busy)} onClick={() => runAction('Nueva jornada generada.', () => apiRequest('/training-lab/day/start', { method: 'POST' }, token))} className="flex h-10 items-center gap-2 rounded-md bg-brand-gold px-4 text-sm font-semibold text-brand-navy disabled:opacity-60">
              <RefreshCw className="h-4 w-4" /> Generar jornada
            </button>
            <button onClick={() => exportCsv('incorp-laboratorio-misiones.csv', overview.missions)} className="flex h-10 items-center gap-2 rounded-md border border-white/15 bg-white/10 px-4 text-sm font-semibold">
              <Download className="h-4 w-4" /> Exportar misiones
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Nivel profesional" value={overview.profile.level} delta={`${overview.profile.xp}/${overview.profile.nextLevelXp} XP`} icon={Trophy} tone="bg-brand-gold/15 text-brand-gold" />
        <MetricCard label="Escenarios activos" value={overview.stats.activeScenarios} delta="Trabajo pendiente" icon={Target} tone="bg-sky-500/15 text-sky-500" />
        <MetricCard label="Precision" value={`${overview.profile.precision}%`} delta={`${overview.profile.streakDays} dias de racha`} icon={ShieldCheck} tone="bg-emerald-500/15 text-emerald-500" />
        <MetricCard label="Tiempo medio" value={`${overview.profile.averageMinutes}m`} delta={overview.profile.specialization} icon={Clock} tone="bg-purple-500/15 text-purple-500" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <Panel title="Perfil profesional del analista">
          <div className="grid gap-4">
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">Progreso de nivel</span>
                <span className="text-slate-500">{xpPercent}%</span>
              </div>
              <div className="mt-2 h-3 rounded-full bg-slate-200 dark:bg-slate-800">
                <div className="h-3 rounded-full bg-brand-gold" style={{ width: `${xpPercent}%` }} />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['Horas simuladas', overview.profile.simulatedHours],
                ['Casos resueltos', overview.profile.casesResolved],
                ['Alertas revisadas', overview.profile.alertsReviewed],
                ['Accesos revisados', overview.profile.accessReviewed]
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
                  <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
                  <p className="mt-2 text-2xl font-semibold">{String(value)}</p>
                </div>
              ))}
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.18} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#D7B648" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Panel>

        <Panel title="Objetivos diarios y semanales">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="grid gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Diarios</p>
              {overview.stats.dailyObjectives.map((objective) => <ObjectiveProgress key={objective.label} {...objective} />)}
            </div>
            <div className="grid gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Semanales</p>
              {overview.stats.weeklyObjectives.map((objective) => <ObjectiveProgress key={objective.label} {...objective} />)}
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <Panel title="Misiones asignadas por el SOC">
          <div className="grid gap-3">
            {overview.missions.map((mission) => (
              <div key={mission.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap gap-2">
                      <StatusBadge value={mission.status} />
                      <span className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold dark:border-slate-800">{mission.difficulty}</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold">{mission.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{mission.category} - {mission.xp} XP - vence {dateTime.format(new Date(mission.dueAt))}</p>
                  </div>
                  <button disabled={busy === mission.id || mission.status === 'completed'} onClick={() => runAction('Mision completada.', () => apiRequest(`/training-lab/missions/${mission.id}/complete`, { method: 'POST' }, token))} className="rounded-md bg-brand-navy px-3 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:bg-brand-gold dark:text-brand-navy">
                    Completar
                  </button>
                </div>
                <div className="mt-3 h-2 rounded-full bg-slate-200 dark:bg-slate-800">
                  <div className="h-2 rounded-full bg-brand-gold" style={{ width: `${mission.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Motor de escenarios dinamicos">
          <div className="mb-4 flex flex-wrap gap-2">
            {overview.scenarios.slice(0, 8).map((scenario) => (
              <button key={scenario.id} onClick={() => setSelectedScenarioId(scenario.id)} className={`rounded-md border px-3 py-2 text-sm font-semibold ${selectedScenarioId === scenario.id ? 'border-brand-gold bg-brand-gold/15' : 'border-slate-200 dark:border-slate-800'}`}>
                {scenario.type}
              </button>
            ))}
          </div>
          {activeScenario ? (
            <div className="grid gap-4">
              <TrainingScenarioCard
                scenario={activeScenario}
                busy={Boolean(busy)}
                onStart={(scenario) => runAction('Escenario iniciado.', () => apiRequest(`/training-lab/scenarios/${scenario.id}/start`, { method: 'POST' }, token))}
                onComplete={(scenario) => runAction('Escenario cerrado con retroalimentacion.', () => apiRequest(`/training-lab/scenarios/${scenario.id}/complete`, { method: 'POST', body: JSON.stringify({ decision, note }) }, token))}
              />
              <div className="grid gap-3 md:grid-cols-2">
                <label className="block">
                  <span className="text-sm font-semibold">Decision del analista</span>
                  <select value={decision} onChange={(event) => setDecision(event.target.value)} className="mt-1 h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-800 dark:bg-[#090b18]">
                    {['Actividad normal documentada', 'Falso positivo', 'Incidente menor', 'Error humano', 'Permisos incorrectos', 'Caso escalado'].map((value) => <option key={value} value={value}>{value}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm font-semibold">Nota de cierre</span>
                  <input value={note} onChange={(event) => setNote(event.target.value)} className="mt-1 h-10 w-full rounded-md border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-800 dark:bg-[#090b18]" />
                </label>
              </div>
            </div>
          ) : <EmptyState title="Sin escenarios" description="Genera una nueva jornada para recibir escenarios de entrenamiento." />}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Academia INCORP">
          <div className="grid gap-3">
            {overview.lessons.map((lesson) => (
              <div key={lesson.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{lesson.title}</p>
                    <p className="mt-1 text-xs text-slate-500">{lesson.summary}</p>
                    <p className="mt-2 text-xs font-semibold text-brand-gold">{lesson.minutes} min - {lesson.xp} XP</p>
                  </div>
                  <button disabled={lesson.status === 'completed' || Boolean(busy)} onClick={() => runAction('Leccion completada.', () => apiRequest(`/training-lab/lessons/${lesson.id}/complete`, { method: 'POST' }, token))} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-50 dark:border-slate-800">
                    {lesson.status === 'completed' ? 'Completada' : 'Completar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Tutor inteligente de apoyo">
          <div className="grid gap-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#090b18]">
              <Lightbulb className="h-5 w-5 text-brand-gold" />
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">El tutor orienta el analisis, pero no resuelve investigaciones ni toma decisiones.</p>
            </div>
            <button disabled={Boolean(busy)} onClick={async () => {
              setBusy('tutor');
              try {
                const result = await apiRequest<{ guidance: string[] }>('/training-lab/tutor', { method: 'POST', body: JSON.stringify({ scenarioId: activeScenario?.id }) }, token);
                setTutorGuidance(result.guidance);
                toast('info', 'Tutor consultado.');
              } catch (error) {
                toast('error', error instanceof Error ? error.message : 'No se pudo consultar el tutor.');
              } finally {
                setBusy('');
              }
            }} className="flex h-10 items-center justify-center gap-2 rounded-md bg-brand-navy px-3 text-sm font-semibold text-white disabled:opacity-60 dark:bg-brand-gold dark:text-brand-navy">
              <Lightbulb className="h-4 w-4" /> Pedir orientacion
            </button>
            <div className="grid gap-2">
              {(tutorGuidance.length ? tutorGuidance : overview.tutorTips).map((tip) => <div key={tip} className="rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-800">{tip}</div>)}
            </div>
          </div>
        </Panel>

        <Panel title="Logros y campanas">
          <div className="mb-4 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{overview.campaign.title}</span>
              <span className="text-xs text-slate-500">{overview.campaign.progress}%</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-800">
              <div className="h-2 rounded-full bg-brand-gold" style={{ width: `${overview.campaign.progress}%` }} />
            </div>
            <p className="mt-2 text-xs text-slate-500">{overview.campaign.focus}</p>
          </div>
          <div className="grid gap-2">
            {overview.achievements.map((achievement) => (
              <div key={achievement.id} className={`rounded-md border px-3 py-2 text-sm ${achievement.unlocked ? 'border-brand-gold/50 bg-brand-gold/10' : 'border-slate-200 dark:border-slate-800'}`}>
                <div className="flex items-center gap-2">
                  <Trophy className={`h-4 w-4 ${achievement.unlocked ? 'text-brand-gold' : 'text-slate-400'}`} />
                  <span className="font-semibold">{achievement.title}</span>
                  <span className="ml-auto text-xs text-slate-500">{achievement.badge}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{achievement.description}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Panel title="Informes de rendimiento">
          <div className="grid gap-3 md:grid-cols-3">
            {overview.reports.map((report) => (
              <div key={report.period} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-sm font-semibold">{report.period}</p>
                <p className="mt-2 text-2xl font-semibold">{report.productivity}%</p>
                <p className="mt-1 text-xs text-slate-500">{report.errors} errores simulados</p>
                <p className="mt-3 text-xs text-slate-500">{report.recommendation}</p>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Historial de aprendizaje">
          <div className="max-h-72 space-y-2 overflow-auto pr-1 thin-scrollbar">
            {overview.activity.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-3 rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-800">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{entry.action}</p>
                  <p className="text-xs text-slate-500">{dateTime.format(new Date(entry.timestamp))}</p>
                </div>
                <span className="shrink-0 rounded-md bg-brand-gold/15 px-2 py-1 text-xs font-semibold text-brand-gold">+{entry.xp} XP</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function ReportsPage({ token, toast }: { token: string; toast: (type: Toast['type'], message: string) => void }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [summary, setSummary] = useState<any>(null);

  async function generate() {
    try {
      const result = await apiRequest<any>(`/reports/security-summary${queryString({ from, to })}`, {}, token);
      setSummary(result);
      toast('success', 'Reporte generado.');
    } catch (error) {
      toast('error', error instanceof Error ? error.message : 'No se pudo generar el reporte.');
    }
  }

  const rows = summary ? [
    { metric: 'Empleados', value: summary.employees.total },
    { metric: 'Usuarios activos', value: summary.employees.active },
    { metric: 'Accesos permitidos', value: summary.access.granted },
    { metric: 'Accesos fallidos', value: summary.access.failed },
    { metric: 'Alertas abiertas', value: summary.alerts.open },
    { metric: 'Incidentes abiertos', value: summary.incidents.open },
    { metric: 'Dispositivos', value: summary.devices.total }
  ] : [];

  return (
    <Panel title="Reportes">
      <div className="mb-4 rounded-lg border border-brand-gold/30 bg-slate-50 p-4 dark:bg-[#090b18]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3"><BrandLogo size="md" /><div><p className="text-sm font-semibold">{BRAND.name}</p><p className="text-xs text-slate-500">{BRAND.subtitle}</p></div></div>
          <div className="flex flex-wrap gap-2">
            <input value={from} onChange={(event) => setFrom(event.target.value)} type="date" className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-800 dark:bg-[#111521]" />
            <input value={to} onChange={(event) => setTo(event.target.value)} type="date" className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm dark:border-slate-800 dark:bg-[#111521]" />
            <button onClick={generate} className="rounded-md bg-brand-navy px-3 text-sm font-semibold text-white dark:bg-brand-gold dark:text-brand-navy">Generar</button>
          </div>
        </div>
      </div>
      {summary ? (
        <>
          <div className="mb-4 flex gap-2">
            <button onClick={() => exportPdfLikeReport('Reporte INCORP')} className="flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold dark:border-slate-800"><FileDown className="h-4 w-4" />PDF</button>
            <button onClick={() => exportCsv('incorp-reporte.csv', rows)} className="flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold dark:border-slate-800"><Download className="h-4 w-4" />Excel</button>
          </div>
          <div className="grid gap-3 md:grid-cols-3">{rows.map((row) => <div key={row.metric} className="rounded-lg border border-slate-200 p-4 dark:border-slate-800"><p className="text-sm text-slate-500">{row.metric}</p><p className="mt-2 text-2xl font-semibold">{row.value}</p></div>)}</div>
        </>
      ) : <p className="text-sm text-slate-500">Selecciona un rango y genera el reporte.</p>}
    </Panel>
  );
}

const statusOptions = [
  { label: 'Activo', value: 'active' },
  { label: 'Conectado', value: 'connected' },
  { label: 'Bloqueado', value: 'blocked' },
  { label: 'Suspendido', value: 'suspended' },
  { label: 'Licencia', value: 'on_leave' }
];
const priorityOptions = [
  { label: 'Baja', value: 'low' }, { label: 'Media', value: 'medium' }, { label: 'Alta', value: 'high' }, { label: 'Critica', value: 'critical' }
];
const incidentStatusOptions = [
  { label: 'Abierto', value: 'open' }, { label: 'En progreso', value: 'in_progress' }, { label: 'Resuelto', value: 'resolved' }, { label: 'Cerrado', value: 'closed' }
];

function buildConfigs(openInfo: ResourceHelpers['openInfo']): Record<string, ResourceConfig> {
  return {
    users: {
      key: 'users',
      title: 'Usuarios',
      endpoint: '/employees',
      initialValues: {
        employeeCode: `INCORP-${Date.now().toString().slice(-5)}`, name: '', email: '', phone: '', photoUrl: '', position: '', department: 'Ciberseguridad',
        accessLevel: 1, status: 'active', shift: 'Administrativo 08:00-17:00', supervisor: '', hiredAt: normalizeDate(new Date().toISOString()),
        lastIpAddress: '10.20.0.10', lastDevice: 'Equipo corporativo', permissions: 'profile:read, access:own-history'
      },
      transformSubmit: (values) => ({ ...values, accessLevel: Number(values.accessLevel), permissions: String(values.permissions ?? '').split(',').map((item) => item.trim()).filter(Boolean) }),
      fields: [
        { name: 'employeeCode', label: 'ID', required: true }, { name: 'name', label: 'Nombre', required: true }, { name: 'email', label: 'Correo', required: true },
        { name: 'phone', label: 'Telefono', required: true }, { name: 'photoUrl', label: 'Fotografia URL' }, { name: 'position', label: 'Cargo', required: true },
        { name: 'department', label: 'Departamento', required: true }, { name: 'accessLevel', label: 'Nivel de acceso', type: 'number', required: true },
        { name: 'status', label: 'Estado', type: 'select', options: statusOptions, required: true }, { name: 'shift', label: 'Turno', required: true },
        { name: 'supervisor', label: 'Supervisor', required: true }, { name: 'hiredAt', label: 'Contratacion', type: 'date', required: true },
        { name: 'lastIpAddress', label: 'Ultima IP' }, { name: 'lastDevice', label: 'Dispositivo' }, { name: 'permissions', label: 'Permisos separados por coma', type: 'textarea', required: true }
      ],
      filters: [{ name: 'status', label: 'Estado', type: 'select', options: statusOptions }],
      columns: [
        { key: 'name', label: 'Empleado', sortable: true, render: (row) => <div className="flex items-center gap-3"><img src={row.photoUrl} className="h-9 w-9 rounded-md object-cover" alt="" /><div><p className="font-semibold">{row.name}</p><p className="text-xs text-slate-500">{row.employeeCode} - {row.email}</p></div></div> },
        { key: 'position', label: 'Cargo', sortable: true }, { key: 'department', label: 'Departamento', sortable: true },
        { key: 'accessLevel', label: 'Nivel', sortable: true, render: (row) => `Nivel ${row.accessLevel}` }, { key: 'status', label: 'Estado', sortable: true, render: (row) => <StatusBadge value={row.status} /> },
        { key: 'lastIpAddress', label: 'Ultima IP' }
      ],
      rowActions: (row, helpers) => (
        <>
          <button onClick={() => helpers.openInfo('Permisos', <div className="flex flex-wrap gap-2">{row.permissions?.map((permission: string) => <StatusBadge key={permission} value={permission} />)}</div>)} className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold dark:border-slate-800">Permisos</button>
          <button onClick={() => helpers.openInfo('Sesiones', <pre className="whitespace-pre-wrap text-xs">{JSON.stringify(row.sessions ?? [], null, 2)}</pre>)} className="rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold dark:border-slate-800">Sesiones</button>
          <button onClick={async () => { await helpers.request(`/employees/${row.id}/${row.status === 'blocked' ? 'unblock' : 'block'}`, { method: 'PATCH' }); helpers.toast('success', row.status === 'blocked' ? 'Usuario desbloqueado.' : 'Usuario bloqueado.'); helpers.refresh(); }} className="grid h-8 w-8 place-items-center rounded-md border border-slate-200 dark:border-slate-800" title={row.status === 'blocked' ? 'Desbloquear' : 'Bloquear'}>
            {row.status === 'blocked' ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          </button>
        </>
      )
    },
    access: {
      key: 'access', title: 'Accesos', endpoint: '/access-events', initialValues: { employeeName: '', door: '', building: 'Edificio A', zone: '', result: 'granted', ipAddress: '', browser: '', operatingSystem: '', location: 'Santo Domingo, Republica Dominicana', status: '' },
      fields: [
        { name: 'employeeName', label: 'Usuario', required: true }, { name: 'door', label: 'Puerta', required: true }, { name: 'building', label: 'Edificio', type: 'select', options: ['Edificio A', 'Edificio B', 'Edificio C'].map((value) => ({ label: value, value })), required: true },
        { name: 'zone', label: 'Zona', required: true }, { name: 'result', label: 'Resultado', type: 'select', options: [{ label: 'Permitido', value: 'granted' }, { label: 'Denegado', value: 'denied' }, { label: 'Escalado', value: 'escalated' }], required: true },
        { name: 'ipAddress', label: 'IP', required: true }, { name: 'browser', label: 'Navegador', required: true }, { name: 'operatingSystem', label: 'Sistema operativo', required: true }, { name: 'location', label: 'Ubicacion', required: true }, { name: 'status', label: 'Estado operativo', required: true }
      ],
      filters: [{ name: 'building', label: 'Edificio', type: 'select', options: ['Edificio A', 'Edificio B', 'Edificio C'].map((value) => ({ label: value, value })) }],
      columns: [
        { key: 'createdAt', label: 'Fecha', sortable: true, render: (row) => dateTime.format(new Date(row.createdAt)) }, { key: 'employeeName', label: 'Usuario', sortable: true }, { key: 'door', label: 'Puerta', sortable: true },
        { key: 'building', label: 'Edificio', sortable: true }, { key: 'result', label: 'Resultado', sortable: true, render: (row) => <StatusBadge value={row.result} /> }, { key: 'ipAddress', label: 'IP', sortable: true }
      ]
    },
    logs: {
      key: 'logs', title: 'Logs', endpoint: '/audit-logs', initialValues: { eventType: '', actor: '', target: '', ipAddress: '', device: '', result: 'success' },
      fields: [{ name: 'eventType', label: 'Evento', required: true }, { name: 'actor', label: 'Actor', required: true }, { name: 'target', label: 'Objetivo' }, { name: 'ipAddress', label: 'IP', required: true }, { name: 'device', label: 'Dispositivo', required: true }, { name: 'result', label: 'Resultado', required: true }],
      columns: [{ key: 'createdAt', label: 'Fecha', sortable: true, render: (row) => dateTime.format(new Date(row.createdAt)) }, { key: 'eventType', label: 'Evento', sortable: true }, { key: 'actor', label: 'Actor', sortable: true }, { key: 'target', label: 'Objetivo', sortable: true }, { key: 'result', label: 'Resultado', sortable: true, render: (row) => <StatusBadge value={row.result} /> }]
    },
    alerts: {
      key: 'alerts', title: 'Alertas', endpoint: '/alerts', initialValues: { title: '', category: '', priority: 'medium', status: 'open', source: '', affectedUser: '', description: '' },
      fields: [{ name: 'title', label: 'Titulo', required: true }, { name: 'category', label: 'Categoria', required: true }, { name: 'priority', label: 'Prioridad', type: 'select', options: priorityOptions, required: true }, { name: 'status', label: 'Estado', type: 'select', options: [{ label: 'Abierta', value: 'open' }, { label: 'En revision', value: 'reviewing' }, { label: 'Cerrada', value: 'closed' }], required: true }, { name: 'source', label: 'Fuente', required: true }, { name: 'affectedUser', label: 'Usuario afectado', required: true }, { name: 'description', label: 'Descripcion', type: 'textarea', required: true }],
      filters: [{ name: 'priority', label: 'Prioridad', type: 'select', options: priorityOptions }],
      columns: [{ key: 'createdAt', label: 'Fecha', sortable: true, render: (row) => dateTime.format(new Date(row.createdAt)) }, { key: 'title', label: 'Titulo', sortable: true }, { key: 'category', label: 'Categoria', sortable: true }, { key: 'priority', label: 'Prioridad', sortable: true, render: (row) => <StatusBadge value={row.priority} /> }, { key: 'status', label: 'Estado', sortable: true, render: (row) => <StatusBadge value={row.status} /> }, { key: 'affectedUser', label: 'Usuario', sortable: true }]
    },
    incidents: {
      key: 'incidents', title: 'Incidentes', endpoint: '/incidents', initialValues: { title: '', priority: 'medium', status: 'open', assignedTo: 'Anthony Montaggioni', description: '', comment: '' },
      fields: [{ name: 'title', label: 'Titulo', required: true }, { name: 'priority', label: 'Prioridad', type: 'select', options: priorityOptions, required: true }, { name: 'assignedTo', label: 'Asignado a', required: true }, { name: 'description', label: 'Descripcion', type: 'textarea', required: true }],
      editFields: [{ name: 'title', label: 'Titulo', required: true }, { name: 'priority', label: 'Prioridad', type: 'select', options: priorityOptions, required: true }, { name: 'status', label: 'Estado', type: 'select', options: incidentStatusOptions, required: true }, { name: 'assignedTo', label: 'Asignado a', required: true }, { name: 'description', label: 'Descripcion', type: 'textarea', required: true }, { name: 'comment', label: 'Comentario', type: 'textarea' }],
      columns: [{ key: 'updatedAt', label: 'Actualizado', sortable: true, render: (row) => dateTime.format(new Date(row.updatedAt)) }, { key: 'title', label: 'Titulo', sortable: true }, { key: 'priority', label: 'Prioridad', sortable: true, render: (row) => <StatusBadge value={row.priority} /> }, { key: 'status', label: 'Estado', sortable: true, render: (row) => <StatusBadge value={row.status} /> }, { key: 'assignedTo', label: 'Asignado', sortable: true }]
    },
    devices: {
      key: 'devices', title: 'Dispositivos', endpoint: '/devices', initialValues: { assetTag: `INCORP-DEV-${Date.now().toString().slice(-5)}`, name: '', type: 'Laptop', owner: '', operatingSystem: '', ipAddress: '', location: 'Edificio A', status: 'healthy' },
      fields: [{ name: 'assetTag', label: 'Asset tag', required: true }, { name: 'name', label: 'Nombre', required: true }, { name: 'type', label: 'Tipo', required: true }, { name: 'owner', label: 'Propietario', required: true }, { name: 'operatingSystem', label: 'Sistema', required: true }, { name: 'ipAddress', label: 'IP', required: true }, { name: 'location', label: 'Ubicacion', required: true }, { name: 'status', label: 'Estado', type: 'select', options: [{ label: 'Saludable', value: 'healthy' }, { label: 'Advertencia', value: 'warning' }, { label: 'Cuarentena', value: 'quarantined' }, { label: 'Offline', value: 'offline' }], required: true }],
      filters: [{ name: 'status', label: 'Estado', type: 'select', options: [{ label: 'Saludable', value: 'healthy' }, { label: 'Advertencia', value: 'warning' }, { label: 'Cuarentena', value: 'quarantined' }, { label: 'Offline', value: 'offline' }] }],
      columns: [{ key: 'assetTag', label: 'Asset', sortable: true }, { key: 'name', label: 'Nombre', sortable: true }, { key: 'type', label: 'Tipo', sortable: true }, { key: 'owner', label: 'Propietario', sortable: true }, { key: 'ipAddress', label: 'IP', sortable: true }, { key: 'status', label: 'Estado', sortable: true, render: (row) => <StatusBadge value={row.status} /> }]
    },
    settings: {
      key: 'settings', title: 'Configuracion', endpoint: '/settings', initialValues: { key: '', label: '', value: '', category: 'general', sensitive: false },
      fields: [{ name: 'key', label: 'Clave', required: true }, { name: 'label', label: 'Etiqueta', required: true }, { name: 'value', label: 'Valor', required: true }, { name: 'category', label: 'Categoria', required: true }, { name: 'sensitive', label: 'Sensible', type: 'checkbox' }],
      editFields: [{ name: 'label', label: 'Etiqueta', required: true }, { name: 'value', label: 'Valor', required: true }, { name: 'category', label: 'Categoria', required: true }, { name: 'sensitive', label: 'Sensible', type: 'checkbox' }],
      columns: [{ key: 'key', label: 'Clave', sortable: true }, { key: 'label', label: 'Etiqueta', sortable: true }, { key: 'value', label: 'Valor' }, { key: 'category', label: 'Categoria', sortable: true }, { key: 'sensitive', label: 'Sensible', render: (row) => row.sensitive ? 'Si' : 'No' }]
    }
  };
}

function ProfilePage({ token, toast }: { token: string; toast: (type: Toast['type'], message: string) => void }) {
  const [profile, setProfile] = useState<any>(null);
  useEffect(() => {
    apiRequest('/auth/me', {}, token).then(setProfile).catch((error) => toast('error', error instanceof Error ? error.message : 'No se pudo cargar perfil.'));
  }, []);
  return (
    <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
      <Panel title="Perfil corporativo">
        <div className="mb-5 rounded-lg border border-brand-gold/30 bg-slate-50 p-4 dark:bg-[#090b18]"><BrandLogo size="lg" label /></div>
        <img src={profile?.profilePhotoUrl} alt="" className="mb-4 h-24 w-24 rounded-lg border border-brand-gold/30 object-cover" />
        <p className="text-lg font-semibold">{profile?.name ?? 'Anthony Montaggioni'}</p>
        <p className="text-sm text-slate-500">{profile?.role ?? 'Tecnico Junior de Ciberseguridad'}</p>
        <div className="mt-4 grid gap-2 text-sm">
          {[
            ['Correo', profile?.email],
            ['Departamento', profile?.department],
            ['Empresa', profile?.company],
            ['Pais', profile?.country],
            ['Nivel', profile?.accessLevel],
            ['Estado', profile?.status],
            ['Ultimo acceso', profile?.lastAccessAt ? dateTime.format(new Date(profile.lastAccessAt)) : 'Pendiente']
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-md border border-slate-200 p-2 dark:border-slate-800">
              <span className="block text-xs text-slate-500">{label}</span>
              <strong>{String(value ?? 'No disponible')}</strong>
            </div>
          ))}
        </div>
      </Panel>
      <div className="grid gap-4">
        <Panel title="Productividad y actividad">
          <div className="grid gap-3 md:grid-cols-4">
            {[
              ['Casos investigados', profile?.productivity?.investigatedCases ?? 0],
              ['Reportes generados', profile?.productivity?.generatedReports ?? 0],
              ['Alertas revisadas', profile?.productivity?.reviewedAlerts ?? 0],
              ['Productividad mensual', `${profile?.productivity?.monthly ?? 91}%`]
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-semibold">{String(value)}</p>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Permisos asignados">
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {(profile?.permissions ?? []).map((permission: string) => <div key={permission} className="rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold dark:border-slate-800">{permission}</div>)}
          </div>
        </Panel>
        <Panel title="Dispositivos y autenticacion">
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Dispositivos autorizados</h3>
              <div className="mt-2 grid gap-2">{(profile?.authorizedDevices ?? []).map((device: string) => <div key={device} className="rounded-md border border-slate-200 p-2 text-sm dark:border-slate-800">{device}</div>)}</div>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Historial de autenticacion</h3>
              <div className="mt-2 grid gap-2">{(profile?.authHistory ?? []).slice(0, 5).map((entry: any) => <div key={`${entry.date}-${entry.ipAddress}`} className="rounded-md border border-slate-200 p-2 text-sm dark:border-slate-800">{dateTime.format(new Date(entry.date))} - {entry.result}</div>)}</div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<ViewKey>('dashboard');
  const [dark, setDark] = useState(() => localStorage.getItem('incorp_theme') !== 'light');
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem('incorp_token') ?? '');
  const [authProfile, setAuthProfile] = useState<AuthProfile | null>(() => {
    const stored = localStorage.getItem('incorp_auth_profile');
    return stored ? JSON.parse(stored) : null;
  });
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [infoModal, setInfoModal] = useState<{ title: string; body: ReactNode } | null>(null);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [favorites, setFavorites] = useState<ViewKey[]>(() => JSON.parse(localStorage.getItem('incorp_favorites') ?? '[]'));
  const [history, setHistory] = useState<ViewKey[]>(() => JSON.parse(localStorage.getItem('incorp_history') ?? '[]'));
  const [preferences, setPreferencesState] = useState<UserPreferences>(() => JSON.parse(localStorage.getItem('incorp_preferences') ?? '{"compact":false,"reduceMotion":false,"maintenance":false}'));
  const [shortcutPrefix, setShortcutPrefix] = useState('');

  function toast(type: Toast['type'], message: string) {
    const id = Date.now();
    setToasts((current) => [...current, { id, type, message }]);
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 4000);
  }

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('incorp_theme', dark ? 'dark' : 'light');
  }, [dark]);

  function setPreferences(value: UserPreferences) {
    setPreferencesState(value);
    localStorage.setItem('incorp_preferences', JSON.stringify(value));
  }

  useEffect(() => {
    document.documentElement.classList.toggle('compact', preferences.compact);
    document.documentElement.classList.toggle('reduce-motion', preferences.reduceMotion);
  }, [preferences]);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!token) return;
    apiRequest<AuthProfile>('/auth/me', {}, token)
      .then((profile) => {
        setAuthProfile(profile);
        localStorage.setItem('incorp_auth_profile', JSON.stringify(profile));
      })
      .catch(() => {
        localStorage.removeItem('incorp_token');
        localStorage.removeItem('incorp_auth_profile');
        setToken('');
        setAuthProfile(null);
      });
  }, [token]);

  const configs = useMemo(() => buildConfigs((title, body) => setInfoModal({ title, body })), []);

  function navigate(nextView: ViewKey) {
    setView(nextView);
    setHistory((current) => {
      const next = [nextView, ...current.filter((item) => item !== nextView)].slice(0, 8);
      localStorage.setItem('incorp_history', JSON.stringify(next));
      return next;
    });
    window.location.hash = nextView;
  }

  function toggleFavorite(target: ViewKey) {
    setFavorites((current) => {
      const next = current.includes(target) ? current.filter((item) => item !== target) : [target, ...current].slice(0, 6);
      localStorage.setItem('incorp_favorites', JSON.stringify(next));
      toast('info', current.includes(target) ? 'Favorito eliminado.' : 'Favorito agregado.');
      return next;
    });
  }

  useEffect(() => {
    const validViews: ViewKey[] = ['dashboard', 'users', 'access', 'events', 'logs', 'alerts', 'incidents', 'reports', 'devices', 'laboratory', 'settings', 'profile', 'forbidden', 'notfound', 'servererror', 'maintenance'];
    const fromHash = window.location.hash.replace('#', '') as ViewKey;
    if (fromHash) navigate(validViews.includes(fromHash) ? fromHash : 'notfound');
  }, []);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return;
      if (event.key === '/') {
        event.preventDefault();
        document.querySelector<HTMLInputElement>('input[aria-label="Busqueda global"]')?.focus();
        return;
      }
      if (event.key === '?') {
        setPreferencesOpen(true);
        return;
      }
      if (shortcutPrefix === 'g') {
        const map: Record<string, ViewKey> = { d: 'dashboard', u: 'users', a: 'alerts', i: 'incidents', r: 'reports', l: 'laboratory' };
        if (map[event.key]) navigate(map[event.key]);
        setShortcutPrefix('');
        return;
      }
      if (event.key === 'g') setShortcutPrefix('g');
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [shortcutPrefix]);

  function authenticate(nextToken: string, profile: AuthProfile) {
    localStorage.setItem('incorp_token', nextToken);
    localStorage.setItem('incorp_auth_profile', JSON.stringify(profile));
    setToken(nextToken);
    setAuthProfile(profile);
  }

  function logout() {
    localStorage.removeItem('incorp_token');
    localStorage.removeItem('incorp_auth_profile');
    setToken('');
    setAuthProfile(null);
    toast('info', 'Sesion cerrada.');
  }

  if (loading) return <SplashScreen />;
  if (!token) return <><Toasts toasts={toasts} /><LoginScreen onLogin={authenticate} toast={toast} /></>;
  if (authProfile && (authProfile.mustChangePassword || !authProfile.onboardingComplete)) {
    return <><Toasts toasts={toasts} /><OnboardingWizard token={token} profile={authProfile} toast={toast} onComplete={(profile) => {
      setAuthProfile(profile);
      localStorage.setItem('incorp_auth_profile', JSON.stringify(profile));
    }} /></>;
  }

  let content: ReactNode;
  const routeView = preferences.maintenance ? 'maintenance' : view;
  if (routeView === 'dashboard') content = <Dashboard token={token} setView={navigate} toast={toast} />;
  else if (routeView === 'laboratory') content = <TrainingLabPage token={token} toast={toast} />;
  else if (routeView === 'reports') content = <ReportsPage token={token} toast={toast} />;
  else if (routeView === 'profile') content = <ProfilePage token={token} toast={toast} />;
  else if (routeView === 'forbidden') content = <SystemPage code="403" title="Acceso restringido" description="Tu rol no tiene permisos suficientes para abrir esta vista. Solicita aprobacion a un administrador." icon={ShieldAlert} action={<button onClick={() => navigate('dashboard')} className="rounded-md bg-brand-navy px-4 py-2 text-sm font-semibold text-white dark:bg-brand-gold dark:text-brand-navy">Volver al dashboard</button>} />;
  else if (routeView === 'servererror') content = <SystemPage code="500" title="Error interno" description="El servicio no pudo completar la operacion. Reintenta o revisa el estado de la API." icon={ServerCrash} action={<button onClick={() => window.location.reload()} className="rounded-md bg-brand-navy px-4 py-2 text-sm font-semibold text-white dark:bg-brand-gold dark:text-brand-navy">Reintentar</button>} />;
  else if (routeView === 'maintenance') content = <SystemPage code="Mantenimiento" title="Plataforma en mantenimiento" description="El centro SOC esta en ventana de mantenimiento. Las operaciones volveran cuando se desactive esta preferencia." icon={Wrench} action={<button onClick={() => setPreferences({ ...preferences, maintenance: false })} className="rounded-md bg-brand-navy px-4 py-2 text-sm font-semibold text-white dark:bg-brand-gold dark:text-brand-navy">Desactivar mantenimiento</button>} />;
  else if (routeView === 'notfound') content = <SystemPage code="404" title="Vista no encontrada" description="La ruta solicitada no existe dentro de la plataforma INCORP." icon={SearchX} action={<button onClick={() => navigate('dashboard')} className="rounded-md bg-brand-navy px-4 py-2 text-sm font-semibold text-white dark:bg-brand-gold dark:text-brand-navy">Ir al dashboard</button>} />;
  else if (routeView === 'events') content = <ResourcePage config={configs.logs} token={token} globalSearch={globalSearch} helpers={{ toast, openInfo: (title, body) => setInfoModal({ title, body }) }} />;
  else content = <ResourcePage config={configs[routeView] ?? configs.users} token={token} globalSearch={globalSearch} helpers={{ toast, openInfo: (title, body) => setInfoModal({ title, body }) }} />;

  return (
    <>
      <Toasts toasts={toasts} />
      <Shell
        view={routeView}
        setView={navigate}
        dark={dark}
        setDark={setDark}
        globalSearch={globalSearch}
        setGlobalSearch={setGlobalSearch}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
        history={history}
        openPreferences={() => setPreferencesOpen(true)}
        logout={logout}
        userName={authProfile?.name ?? 'Anthony Montaggioni'}
        userRole={authProfile?.role ?? 'Tecnico Junior de Ciberseguridad'}
      >
        {content}
      </Shell>
      {infoModal ? <Modal title={infoModal.title} onClose={() => setInfoModal(null)}>{infoModal.body}</Modal> : null}
      {preferencesOpen ? <PreferencesModal preferences={preferences} setPreferences={setPreferences} onClose={() => setPreferencesOpen(false)} setView={navigate} /> : null}
    </>
  );
}
