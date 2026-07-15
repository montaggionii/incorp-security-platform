import clsx from 'clsx';

export const BRAND = {
  name: 'INCORP Security Management Platform',
  shortName: 'INCORP',
  subtitle: 'Empresa de Servicios de Seguridad - Republica Dominicana',
  soc: 'Security Operations Center (SOC)',
  logoPng: '/brand/incorp-logo.png',
  logoSvg: '/brand/incorp-logo.svg'
};

export function BrandLogo({
  size = 'md',
  label = false,
  className
}: {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  label?: boolean;
  className?: string;
}) {
  const sizeClass = {
    xs: 'h-9 w-9',
    sm: 'h-11 w-11',
    md: 'h-14 w-14',
    lg: 'h-20 w-20',
    xl: 'h-28 w-28'
  }[size];

  return (
    <div className={clsx('flex items-center gap-3', className)}>
      <img
        src={BRAND.logoPng}
        alt="INCORP Servicios de Seguridad"
        className={clsx(sizeClass, 'shrink-0 rounded-full object-contain logo-shine')}
      />
      {label ? (
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold tracking-normal text-slate-950 dark:text-white">{BRAND.shortName}</span>
          <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{BRAND.soc}</span>
        </span>
      ) : null}
    </div>
  );
}
