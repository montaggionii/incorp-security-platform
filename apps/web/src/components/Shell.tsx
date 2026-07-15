import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  ClipboardList,
  FileText,
  Gauge,
  GraduationCap,
  HardDrive,
  History,
  Keyboard,
  LayoutDashboard,
  LockKeyhole,
  Moon,
  Search,
  Settings,
  Star,
  Sun,
  User,
  Users
} from 'lucide-react';
import clsx from 'clsx';
import type { ReactNode } from 'react';
import { BRAND, BrandLogo } from './BrandLogo';

export type ViewKey =
  | 'dashboard'
  | 'users'
  | 'access'
  | 'events'
  | 'logs'
  | 'alerts'
  | 'incidents'
  | 'reports'
  | 'devices'
  | 'laboratory'
  | 'settings'
  | 'profile'
  | 'forbidden'
  | 'notfound'
  | 'servererror'
  | 'maintenance';

const navItems = [
  ['dashboard', LayoutDashboard, 'Dashboard'],
  ['users', Users, 'Usuarios'],
  ['access', LockKeyhole, 'Accesos'],
  ['events', Activity, 'Eventos'],
  ['logs', FileText, 'Logs'],
  ['alerts', AlertTriangle, 'Alertas'],
  ['incidents', ClipboardList, 'Incidentes'],
  ['reports', BarChart3, 'Reportes'],
  ['devices', HardDrive, 'Dispositivos'],
  ['laboratory', GraduationCap, 'Laboratorio'],
  ['settings', Settings, 'Configuracion'],
  ['profile', User, 'Perfil']
] as const;

export function Shell({
  view,
  setView,
  dark,
  setDark,
  globalSearch,
  setGlobalSearch,
  favorites,
  toggleFavorite,
  history,
  openPreferences,
  logout,
  userName,
  userRole,
  children
}: {
  view: ViewKey;
  setView: (view: ViewKey) => void;
  dark: boolean;
  setDark: (value: boolean) => void;
  globalSearch: string;
  setGlobalSearch: (value: string) => void;
  favorites: ViewKey[];
  toggleFavorite: (view: ViewKey) => void;
  history: ViewKey[];
  openPreferences: () => void;
  logout: () => void;
  userName: string;
  userRole: string;
  children: ReactNode;
}) {
  const currentLabel = navItems.find(([key]) => key === view)?.[2] ?? 'Sistema';

  return (
    <div className="min-h-screen bg-slate-100 text-slate-950 dark:bg-[#070817] dark:text-slate-100">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-72 border-r border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-[#090b18] lg:block">
        <button onClick={() => setView('dashboard')} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left">
          <BrandLogo size="md" label />
        </button>
        <button onClick={() => setView('profile')} className="mt-3 w-full rounded-md border border-slate-200 bg-slate-50 p-3 text-left dark:border-slate-800 dark:bg-[#111521]">
          <p className="text-sm font-semibold text-slate-950 dark:text-white">{userName}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{userRole}</p>
        </button>

        <nav className="mt-6 space-y-1">
          {navItems.map(([key, Icon, label]) => (
            <button
              key={key}
              onClick={() => setView(key)}
              className={clsx(
                'flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium transition',
                view === key
                  ? 'bg-brand-navy text-white shadow-sm ring-1 ring-brand-gold/40 dark:bg-brand-gold dark:text-brand-navy'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Star className="h-3.5 w-3.5 text-brand-gold" />
            Favoritos
          </div>
          <div className="space-y-1">
            {favorites.length ? favorites.slice(0, 4).map((item) => {
              const nav = navItems.find(([key]) => key === item);
              if (!nav) return null;
              const [, Icon, label] = nav;
              return (
                <button key={item} onClick={() => setView(item)} className="flex h-8 w-full items-center gap-2 rounded-md px-3 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900">
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            }) : <p className="px-3 text-xs text-slate-500">Marca pantallas con estrella.</p>}
          </div>
        </div>

        <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <History className="h-3.5 w-3.5" />
            Historial
          </div>
          <div className="space-y-1">
            {history.slice(0, 3).map((item, index) => {
              const nav = navItems.find(([key]) => key === item);
              return nav ? <button key={`${item}-${index}`} onClick={() => setView(item)} className="block w-full truncate rounded-md px-3 py-1.5 text-left text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900">{nav[2]}</button> : null;
            })}
          </div>
        </div>

        <div className="absolute bottom-5 left-4 right-4 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#111521]">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Gauge className="h-4 w-4 text-brand-gold" />
            Estado operacional
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">IAM, CCTV, EDR, SIEM y control de acceso activos.</p>
        </div>
      </aside>

      <main className="lg:pl-72">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-[#090b18]/92">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <BrandLogo size="sm" className="lg:hidden" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-gold">{BRAND.subtitle}</p>
                <h1 className="mt-1 text-xl font-semibold tracking-normal text-slate-950 dark:text-white">{BRAND.name}</h1>
                <nav aria-label="Breadcrumb" className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <button onClick={() => setView('dashboard')} className="hover:text-brand-gold">Dashboard</button>
                  <span>/</span>
                  <span aria-current="page">{currentLabel}</span>
                </nav>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{userName} - {userRole}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative block min-w-64 flex-1 lg:flex-none">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  aria-label="Busqueda global"
                  value={globalSearch}
                  onChange={(event) => setGlobalSearch(event.target.value)}
                  className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-brand-gold dark:border-slate-800 dark:bg-[#111521]"
                  placeholder="Buscar usuario, IP, alerta..."
                />
              </label>
              <button
                onClick={() => setDark(!dark)}
                className="grid h-9 w-9 place-items-center rounded-md border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111521]"
                title={dark ? 'Tema claro' : 'Tema oscuro'}
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                onClick={() => toggleFavorite(view)}
                className="grid h-9 w-9 place-items-center rounded-md border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111521]"
                title={favorites.includes(view) ? 'Quitar favorito' : 'Agregar favorito'}
              >
                <Star className={favorites.includes(view) ? 'h-4 w-4 fill-brand-gold text-brand-gold' : 'h-4 w-4'} />
              </button>
              <button
                onClick={openPreferences}
                className="grid h-9 w-9 place-items-center rounded-md border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111521]"
                title="Preferencias y atajos"
              >
                <Keyboard className="h-4 w-4" />
              </button>
              <button
                onClick={() => setView('access')}
                className="flex h-9 items-center gap-2 rounded-md bg-brand-navy px-3 text-sm font-semibold text-white shadow-sm ring-1 ring-brand-gold/30 dark:bg-brand-gold dark:text-brand-navy"
              >
                <Building2 className="h-4 w-4" />
                Centro Santo Domingo
              </button>
              <button onClick={logout} className="h-9 rounded-md border border-slate-200 px-3 text-sm font-semibold dark:border-slate-800">
                Salir
              </button>
            </div>
          </div>
        </header>
        <div className="px-4 py-5 sm:px-6 xl:px-8">{children}</div>
      </main>
    </div>
  );
}
