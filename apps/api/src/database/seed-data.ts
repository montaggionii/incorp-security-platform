import { AccessLevel, AccessResult, AlertPriority, EmployeeStatus, IncidentStatus } from '../common/enums';
import { JUNIOR_CYBERSECURITY_PERMISSIONS } from '../common/permissions';
import { Employee, SessionRecord } from '../employees/employee.entity';
import { AccessEvent } from '../access-events/access-event.entity';
import { AuditLog } from '../audit-logs/audit-log.entity';
import { SecurityAlert } from '../alerts/security-alert.entity';
import { Incident } from '../incidents/incident.entity';
import { Device } from '../devices/device.entity';

const firstNames = [
  'Adrian', 'Alejandro', 'Altagracia', 'Amanda', 'Ana', 'Anthony', 'Ariel', 'Beatriz', 'Carlos', 'Carmen',
  'Claudia', 'Cristian', 'Daniel', 'Diana', 'Eduardo', 'Elena', 'Emmanuel', 'Estefany', 'Francisco', 'Gabriela',
  'Hector', 'Isabel', 'Javier', 'Jose', 'Juan', 'Karina', 'Laura', 'Luis', 'Manuel', 'Maria', 'Miguel',
  'Natalia', 'Osvaldo', 'Paola', 'Patricia', 'Rafael', 'Ramona', 'Ricardo', 'Rosa', 'Samuel', 'Sofia', 'Victor',
  'Yadira', 'Yamil', 'Yessica'
];

const lastNames = [
  'Acosta', 'Alcantara', 'Arias', 'Bautista', 'Cabrera', 'Castillo', 'Cordero', 'Cruz', 'Diaz', 'Duarte',
  'Espaillat', 'Fernandez', 'Flores', 'Garcia', 'Gomez', 'Gonzalez', 'Guerrero', 'Hernandez', 'Jimenez',
  'Liriano', 'Lopez', 'Martinez', 'Medina', 'Mendez', 'Montero', 'Morales', 'Nunez', 'Ortiz', 'Paredes',
  'Perez', 'Ramirez', 'Reyes', 'Rodriguez', 'Rosario', 'Sanchez', 'Santana', 'Santos', 'Suarez', 'Torres',
  'Vargas'
];

const coreDepartments = [
  'Administracion', 'Vigilancia', 'Operaciones', 'Recursos Humanos', 'Tecnologia', 'Ciberseguridad',
  'Logistica', 'Finanzas', 'Direccion'
];
const departments = [
  ...coreDepartments,
  ...Array.from({ length: 91 }, (_, index) => `Unidad Operativa ${String(index + 1).padStart(2, '0')}`)
];

const positions: Record<string, string[]> = {
  Administracion: ['Asistente Administrativo', 'Coordinador Administrativo', 'Analista Documental'],
  Vigilancia: ['Supervisor de Vigilancia', 'Agente de Seguridad', 'Coordinador de Turno'],
  Operaciones: ['Operador de Sala', 'Coordinador Operativo', 'Analista de Operaciones'],
  'Recursos Humanos': ['Analista de RRHH', 'Reclutador', 'Coordinador de Capacitacion'],
  Tecnologia: ['Soporte Tecnico', 'Administrador de Sistemas', 'Tecnico de Redes'],
  Ciberseguridad: ['Tecnico Junior de Ciberseguridad', 'Analista SOC', 'Coordinador de Seguridad'],
  Logistica: ['Coordinador de Rutas', 'Encargado de Flota', 'Asistente Logistico'],
  Finanzas: ['Analista Financiero', 'Contador', 'Auxiliar de Tesoreria'],
  Direccion: ['Gerente de Area', 'Director Operativo', 'Asistente Ejecutivo']
};

const zoneNames = ['Recepcion', 'Sala de Control', 'Oficina General', 'Data Center', 'CCTV', 'Cuarto de Comunicaciones', 'Archivo', 'Tesoreria', 'Operaciones', 'Vigilancia'];
const zones = Array.from({ length: 20 }, (_, buildingIndex) =>
  zoneNames.slice(0, 5 + (buildingIndex % 5)).map((zone, zoneIndex) => ({
    building: `Edificio ${String.fromCharCode(65 + buildingIndex)}`,
    zone,
    door: `${String.fromCharCode(65 + buildingIndex)}-${String(zoneIndex + 1).padStart(2, '0')}`
  }))
).flat();

const browsers = ['Chrome 126', 'Edge 126', 'Firefox ESR', 'Safari 18'];
const operatingSystems = ['Windows 11 Enterprise', 'Windows 10 Pro', 'macOS 15', 'Ubuntu 24.04 LTS', 'Android 15'];
const devices = ['ThinkPad T14', 'Dell Latitude 5450', 'HP EliteBook 840', 'iPhone 15', 'Samsung Galaxy S24', 'iPad Air'];
const shifts = ['Diurno 06:00-14:00', 'Tarde 14:00-22:00', 'Nocturno 22:00-06:00', 'Administrativo 08:00-17:00'];

export function pick<T>(items: readonly T[], index: number): T {
  return items[index % items.length];
}

export function ip(index: number) {
  return `10.${20 + (index % 8)}.${Math.floor(index / 8) % 255}.${20 + (index % 210)}`;
}

function dateDaysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function permissionsFor(level: AccessLevel, department: string) {
  const base = ['profile:read', 'access:own-history'];
  if (level >= AccessLevel.Administrative) base.push('admin:read', 'reports:read');
  if (level >= AccessLevel.Servers) base.push('servers:read');
  if (level >= AccessLevel.Cctv) base.push('cctv:read');
  if (level >= AccessLevel.Full) base.push('global:read', 'settings:write');
  if (department === 'Ciberseguridad') base.push(...JUNIOR_CYBERSECURITY_PERMISSIONS);
  return [...new Set(base)];
}

function sessionsFor(index: number): SessionRecord[] {
  return Array.from({ length: 3 + (index % 4) }, (_, sessionIndex) => ({
    id: `SES-${index + 1}-${sessionIndex + 1}`,
    startedAt: dateDaysAgo(sessionIndex + (index % 10)).toISOString(),
    endedAt: sessionIndex % 3 === 0 ? undefined : dateDaysAgo(sessionIndex + (index % 10)).toISOString(),
    ipAddress: ip(index + sessionIndex),
    device: pick(devices, index + sessionIndex),
    browser: pick(browsers, index + sessionIndex),
    operatingSystem: pick(operatingSystems, index + sessionIndex),
    result: sessionIndex % 5 === 0 ? 'failed' : 'success'
  }));
}

export function buildEmployees(): Partial<Employee>[] {
  return Array.from({ length: 271 }, (_, index) => {
    const first = pick(firstNames, index);
    const last = pick(lastNames, index * 3);
    const secondLast = pick(lastNames, index * 5 + 7);
    const department = pick(departments, index * 7);
    const accessLevel = Math.min(5, Math.max(1, 1 + (index % 5))) as AccessLevel;
    const status = index % 41 === 0 ? EmployeeStatus.Blocked : index % 13 === 0 ? EmployeeStatus.Connected : EmployeeStatus.Active;
    const name = `${first} ${last} ${secondLast}`;
    return {
      employeeCode: `INCORP-${String(index + 1).padStart(4, '0')}`,
      name,
      email: `${first}.${last}.${index + 1}@incorp.local`.toLowerCase(),
      phone: `+1-809-${String(200 + (index % 700)).padStart(3, '0')}-${String(1000 + index).slice(-4)}`,
      photoUrl: `https://randomuser.me/api/portraits/${index % 2 === 0 ? 'men' : 'women'}/${(index % 90) + 1}.jpg`,
      position: pick(positions[department] ?? ['Analista Operativo', 'Supervisor de Area', 'Coordinador de Seguridad'], index),
      department,
      accessLevel,
      status,
      shift: pick(shifts, index),
      supervisor: `${pick(firstNames, index + 11)} ${pick(lastNames, index + 17)}`,
      hiredAt: dateDaysAgo(120 + index * 9).toISOString().slice(0, 10),
      lastAccessAt: dateDaysAgo(index % 18),
      lastIpAddress: ip(index),
      lastDevice: pick(devices, index),
      permissions: permissionsFor(accessLevel, department),
      sessions: sessionsFor(index),
      registeredDevices: [pick(devices, index), pick(devices, index + 2)]
    };
  });
}

export function buildAccessEvents(employees: Employee[], count = 10000): Partial<AccessEvent>[] {
  return Array.from({ length: count }, (_, index) => {
    const employee = pick(employees, index * 11);
    const zone = pick(zones, index * 5);
    const denied = employee.accessLevel < 4 && ['Data Center', 'CCTV', 'Direccion', 'Tesoreria'].includes(zone.zone);
    return {
      employee,
      employeeName: employee.name,
      door: zone.door,
      building: zone.building,
      zone: zone.zone,
      result: denied || index % 17 === 0 ? AccessResult.Denied : AccessResult.Granted,
      ipAddress: ip(index + 60),
      browser: pick(browsers, index),
      operatingSystem: pick(operatingSystems, index),
      location: 'Santo Domingo, Republica Dominicana',
      status: denied ? 'Zona restringida para el nivel asignado' : 'Validado por control de acceso',
      createdAt: dateDaysAgo(index % 20)
    };
  });
}

export function buildAuditLogs(employees: Employee[], count = 15000): Partial<AuditLog>[] {
  const events = [
    'login exitoso', 'login fallido', 'cambio de contrasena', 'cambio de permisos', 'creacion de usuario',
    'bloqueo de usuario', 'desbloqueo de usuario', 'intentos repetidos', 'cierre de sesion'
  ];
  return Array.from({ length: count }, (_, index) => {
    const employee = pick(employees, index * 13);
    const eventType = pick(events, index);
    return {
      eventType,
      actor: index % 9 === 0 ? 'Anthony Montaggioni' : employee.name,
      target: pick(employees, index + 3).name,
      ipAddress: ip(index + 90),
      device: pick(devices, index),
      result: eventType.includes('fallido') || eventType.includes('repetidos') ? 'warning' : 'success',
      metadata: { department: employee.department, accessLevel: employee.accessLevel, correlationId: `COR-${Date.now()}-${index}` },
      createdAt: dateDaysAgo(index % 15)
    };
  });
}

export function buildAlerts(employees: Employee[], count = 400): Partial<SecurityAlert>[] {
  const templates = [
    ['Demasiados intentos de login', 'Autenticacion', AlertPriority.High],
    ['Acceso fuera del horario', 'Control de acceso', AlertPriority.Medium],
    ['Acceso desde IP desconocida', 'Red', AlertPriority.High],
    ['Cambio de dispositivo', 'Endpoint', AlertPriority.Medium],
    ['Cambio de pais', 'Identidad', AlertPriority.Critical],
    ['Cambio de navegador', 'Sesion', AlertPriority.Low],
    ['Acceso a zona restringida', 'Fisico', AlertPriority.Critical],
    ['Permisos inconsistentes', 'IAM', AlertPriority.High],
    ['Sesion duplicada', 'Sesion', AlertPriority.Medium],
    ['Contrasena proxima a vencer', 'Identidad', AlertPriority.Low]
  ] as const;
  return Array.from({ length: count }, (_, index) => {
    const [title, category, priority] = pick(templates, index * 3);
    const employee = pick(employees, index * 19);
    return {
      title,
      category,
      priority,
      status: index % 5 === 0 ? 'reviewing' : 'open',
      source: pick(['SIEM', 'Control de Acceso', 'EDR', 'IAM', 'CCTV'], index),
      affectedUser: employee.name,
      description: `${title} detectado para ${employee.name}. Requiere revision y documentacion de hallazgos.`,
      evidence: { ipAddress: ip(index + 120), device: pick(devices, index), department: employee.department },
      createdAt: dateDaysAgo(index % 10)
    };
  });
}

export function buildIncidents(count = 800): Partial<Incident>[] {
  const titles = [
    'Revision de acceso denegado en Data Center',
    'Validacion de permisos administrativos',
    'Seguimiento de inicio de sesion fallido',
    'Comprobacion de dispositivo no reconocido',
    'Analisis de alerta por horario inusual',
    'Auditoria de cambio de rol'
  ];
  return Array.from({ length: count }, (_, index) => ({
    title: pick(titles, index),
    status: pick([IncidentStatus.Open, IncidentStatus.InProgress, IncidentStatus.Resolved, IncidentStatus.Closed], index),
    priority: pick([AlertPriority.Low, AlertPriority.Medium, AlertPriority.High, AlertPriority.Critical], index + 1),
    assignedTo: index % 3 === 0 ? 'Anthony Montaggioni' : 'Mesa SOC INCORP',
    reporter: 'Sistema de Monitoreo INCORP',
    description: 'Ticket generado para documentar revision, evidencias, acciones realizadas y recomendacion operativa.',
    comments: [
      { author: 'Anthony Montaggioni', message: 'Se inicia revision inicial y correlacion con logs.', createdAt: dateDaysAgo(index % 7).toISOString() }
    ],
    createdAt: dateDaysAgo(index % 18)
  }));
}

export function buildDevices(employees: Employee[], count = 150): Partial<Device>[] {
  return Array.from({ length: count }, (_, index) => {
    const owner = pick(employees, index * 2);
    const type = index < 60 ? 'Camara IP' : index < 80 ? 'Servidor' : pick(['Laptop', 'Movil', 'Tablet', 'Estacion CCTV', 'Terminal de acceso', 'Switch de red'], index);
    return {
      assetTag: `INCORP-DEV-${String(index + 1).padStart(4, '0')}`,
      name: `${type.replaceAll(' ', '-')}-${String(index + 1).padStart(3, '0')}`,
      type,
      owner: owner.name,
      operatingSystem: pick(operatingSystems, index),
      ipAddress: ip(index + 180),
      location: pick(zones, index).building,
      status: pick(['healthy', 'warning', 'healthy', 'offline', 'quarantined'] as const, index),
      lastSeenAt: dateDaysAgo(index % 8)
    };
  });
}

export { zones, browsers, operatingSystems, devices };
