const http = require('http');
const { randomUUID } = require('crypto');

const PORT = Number(process.env.PORT || 4000);
const now = () => new Date().toISOString();
const statuses = ['active', 'connected', 'blocked', 'suspended', 'on_leave'];
const priorities = ['low', 'medium', 'high', 'critical'];
const buildings = Array.from({ length: 20 }, (_, index) => `Edificio ${String.fromCharCode(65 + index)}`);
const zones = ['Recepcion', 'Sala de Control', 'Oficina General', 'Data Center', 'CCTV', 'Tesoreria', 'Operaciones', 'Vigilancia'];
const departments = ['Centro de Operaciones de Seguridad (SOC)', 'Administracion', 'Vigilancia', 'Operaciones', 'Tecnologia', 'Finanzas', 'Logistica', 'Recursos Humanos'];
const devices = ['ThinkPad T14', 'Dell Latitude', 'Camara IP', 'Servidor', 'Terminal de acceso', 'Switch de red'];
const listeners = new Set();

let admin = {
  name: 'Anthony Montaggioni',
  email: 'anthony.montaggioni@incorp.local',
  role: 'Tecnico Junior de Ciberseguridad',
  department: 'Centro de Operaciones de Seguridad (SOC)',
  company: 'INCORP - Empresa de Servicios de Seguridad',
  country: 'Republica Dominicana',
  accessLevel: 'Tecnico Junior',
  status: 'active',
  verified: true,
  mustChangePassword: true,
  onboardingComplete: false,
  profilePhotoUrl: 'https://ui-avatars.com/api/?name=Anthony+Montaggioni&background=09004F&color=fff',
  lastAccessAt: null,
  permissions: ['logs:read', 'users:read', 'access:read', 'alerts:read', 'incidents:update', 'incidents:create', 'reports:generate', 'devices:read', 'settings:read'],
  productivity: { investigatedCases: 0, generatedReports: 0, reviewedAlerts: 0, averageInvestigationMinutes: 18, weekly: 86, monthly: 91 },
  authorizedDevices: ['ThinkPad T14 SOC-01', 'iPhone corporativo SOC'],
  authHistory: []
};
let currentPassword = 'Golazo2901.';

function pick(items, index) {
  return items[index % items.length];
}

function ip(index) {
  return `10.${20 + (index % 8)}.${Math.floor(index / 8) % 255}.${20 + (index % 210)}`;
}

function dateAgo(index) {
  const date = new Date();
  date.setMinutes(date.getMinutes() - index * 11);
  return date.toISOString();
}

const employees = Array.from({ length: 271 }, (_, index) => {
  const department = pick(departments, index * 3);
  const name = index === 0 ? 'Anthony Montaggioni' : `Empleado Ficticio ${String(index + 1).padStart(3, '0')}`;
  return {
    id: randomUUID(),
    employeeCode: `INCORP-${String(index + 1).padStart(4, '0')}`,
    name,
    email: index === 0 ? admin.email : `empleado.${index + 1}@incorp.local`,
    phone: `+1-809-555-${String(1000 + index).slice(-4)}`,
    photoUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=09004F&color=fff`,
    position: index === 0 ? admin.role : pick(['Analista Operativo', 'Supervisor de Area', 'Agente de Seguridad', 'Tecnico de Redes'], index),
    department,
    accessLevel: 1 + (index % 5),
    status: pick(statuses, index),
    shift: pick(['06:00-14:00', '08:00-17:00', '14:00-22:00', '22:00-06:00'], index),
    supervisor: 'Mesa SOC INCORP',
    hiredAt: '2026-01-01',
    lastAccessAt: dateAgo(index),
    lastIpAddress: ip(index),
    lastDevice: pick(devices, index),
    permissions: ['profile:read', 'access:own-history'],
    sessions: [],
    registeredDevices: [pick(devices, index), pick(devices, index + 2)]
  };
});

const accessEvents = Array.from({ length: 1000 }, (_, index) => {
  const employee = pick(employees, index * 7);
  const building = pick(buildings, index);
  const zone = pick(zones, index * 3);
  const denied = index % 13 === 0 || zone === 'Data Center' && employee.accessLevel < 4;
  return {
    id: randomUUID(),
    employeeName: employee.name,
    door: `${building.slice(-1)}-${String((index % 12) + 1).padStart(2, '0')}`,
    building,
    zone,
    result: denied ? 'denied' : 'granted',
    ipAddress: ip(index + 20),
    browser: pick(['Chrome 126', 'Edge 126', 'Firefox ESR', 'Safari 18'], index),
    operatingSystem: pick(['Windows 11 Enterprise', 'macOS 15', 'Ubuntu 24.04 LTS', 'Android 15'], index),
    location: 'Santo Domingo, Republica Dominicana',
    status: denied ? 'Acceso denegado por regla simulada' : 'Acceso validado',
    createdAt: dateAgo(index)
  };
});

const auditLogs = Array.from({ length: 1200 }, (_, index) => {
  const employee = pick(employees, index * 5);
  const eventType = pick(['login exitoso', 'login fallido', 'cambio de permisos', 'bloqueo automatico', 'cierre de sesion', 'cambio de contrasena'], index);
  return {
    id: randomUUID(),
    eventType,
    actor: index % 9 === 0 ? admin.name : employee.name,
    target: employee.name,
    ipAddress: ip(index + 80),
    device: pick(devices, index),
    result: eventType.includes('fallido') ? 'warning' : 'success',
    metadata: { simulator: true, department: employee.department },
    createdAt: dateAgo(index)
  };
});

const alerts = Array.from({ length: 160 }, (_, index) => {
  const employee = pick(employees, index * 11);
  return {
    id: randomUUID(),
    title: pick(['Acceso fuera de horario', 'Multiples intentos fallidos', 'Cambio inesperado de dispositivo', 'Permisos inconsistentes', 'Acceso a zona restringida'], index),
    category: pick(['Autenticacion', 'Control de acceso', 'Endpoint', 'IAM', 'Fisico'], index),
    priority: pick(priorities, index + 1),
    status: index % 5 === 0 ? 'reviewing' : 'open',
    source: pick(['SIEM', 'IAM', 'EDR', 'Control de Acceso', 'CCTV'], index),
    affectedUser: employee.name,
    description: 'Alerta ficticia generada para entrenamiento defensivo.',
    evidence: { simulator: true, ipAddress: ip(index + 100), department: employee.department },
    createdAt: dateAgo(index),
    updatedAt: dateAgo(index)
  };
});

const incidents = Array.from({ length: 120 }, (_, index) => ({
  id: randomUUID(),
  title: pick(['Investigacion por acceso restringido', 'Revision de permisos administrativos', 'Validacion de dispositivo no reconocido', 'Seguimiento de login fallido'], index),
  status: pick(['open', 'in_progress', 'resolved', 'closed'], index),
  priority: pick(priorities, index),
  assignedTo: index % 3 === 0 ? admin.name : 'Mesa SOC INCORP',
  reporter: 'Sistema de Monitoreo INCORP',
  description: 'Caso ficticio para documentar evidencias, acciones y conclusion.',
  comments: [{ author: admin.name, message: 'Revision inicial registrada.', createdAt: dateAgo(index) }],
  createdAt: dateAgo(index + 5),
  updatedAt: dateAgo(index)
}));

const deviceRows = Array.from({ length: 150 }, (_, index) => ({
  id: randomUUID(),
  assetTag: `INCORP-DEV-${String(index + 1).padStart(4, '0')}`,
  name: `${pick(devices, index).replaceAll(' ', '-')}-${String(index + 1).padStart(3, '0')}`,
  type: index < 60 ? 'Camara IP' : index < 80 ? 'Servidor' : pick(['Laptop', 'Movil', 'Tablet', 'Terminal de acceso', 'Switch de red'], index),
  owner: pick(employees, index * 2).name,
  operatingSystem: pick(['Windows 11 Enterprise', 'Linux', 'Firmware CCTV', 'iOS', 'Android'], index),
  ipAddress: ip(index + 200),
  location: pick(buildings, index),
  status: pick(['healthy', 'healthy', 'warning', 'offline', 'quarantined'], index),
  lastSeenAt: dateAgo(index),
  createdAt: dateAgo(index + 50),
  updatedAt: dateAgo(index)
}));

const settings = [
  { id: randomUUID(), key: 'session_timeout_minutes', label: 'Tiempo de sesion', value: '30', category: 'Identidad', sensitive: false, createdAt: now(), updatedAt: now() },
  { id: randomUUID(), key: 'failed_login_threshold', label: 'Umbral de logins fallidos', value: '5', category: 'Alertas', sensitive: false, createdAt: now(), updatedAt: now() }
];

const scenarioTypes = [
  'Acceso fuera de horario',
  'Cambio inesperado de dispositivo',
  'Multiples inicios fallidos',
  'Permisos inconsistentes',
  'Sesion abierta demasiado tiempo',
  'Tarjeta corporativa caducada',
  'Solicitud de acceso temporal',
  'Acceso denegado a zona restringida',
  'Cambio de ubicacion simulada',
  'Configuracion administrativa incorrecta'
];
const difficulties = ['Muy facil', 'Facil', 'Media', 'Dificil', 'Experto'];
const missionTemplates = [
  ['Revisar cinco accesos recientes', 'Accesos', 20],
  ['Analizar tres incidentes abiertos', 'Incidentes', 35],
  ['Validar permisos de un empleado', 'Permisos', 25],
  ['Documentar una investigacion', 'Casos', 40],
  ['Escalar un caso con riesgo alto', 'Investigaciones', 50],
  ['Generar un informe diario', 'Reportes', 30],
  ['Comprobar dispositivos no habituales', 'Dispositivos', 30],
  ['Cerrar dos alertas revisadas', 'Alertas', 35]
];
const lessonTemplates = [
  ['Control de accesos', 'Buenas practicas para validar entradas, salidas y autorizaciones.', 4],
  ['Principio de minimo privilegio', 'Como revisar permisos sin otorgar accesos innecesarios.', 5],
  ['Gestion de incidentes', 'Pasos generales para documentar, escalar y cerrar investigaciones.', 6],
  ['Auditoria defensiva', 'Lectura de logs, evidencias y trazabilidad en entornos corporativos.', 5],
  ['Seguridad fisica', 'Relaciones entre edificios, zonas, camaras y control de tarjetas.', 4],
  ['Politicas corporativas', 'Uso aceptable, sesiones, cambios de contrasena y revision de cuentas.', 3]
];
const achievementTemplates = [
  ['Primer caso cerrado', 'Completa una investigacion simulada.'],
  ['Especialista en permisos', 'Revisa permisos y detecta inconsistencias.'],
  ['Analista constante', 'Completa objetivos diarios sin retrasos.'],
  ['Especialista en auditoria', 'Consulta evidencias y logs antes de decidir.'],
  ['Respuesta temprana', 'Gestiona una alerta critica durante la jornada.'],
  ['Documentacion impecable', 'Cierra un caso con notas y conclusion claras.']
];

function buildScenario(index, dayOffset = 0) {
  const employee = pick(employees, index * 17 + dayOffset);
  const type = pick(scenarioTypes, index + dayOffset);
  const building = pick(buildings, index * 3 + dayOffset);
  const zone = pick(zones, index * 5 + dayOffset);
  const risk = 1 + ((index + dayOffset) % 5);
  return {
    id: randomUUID(),
    day: dayOffset + 1,
    title: `${type} - ${employee.employeeCode}`,
    type,
    status: index % 4 === 0 ? 'active' : 'pending',
    difficulty: pick(difficulties, index + dayOffset),
    risk,
    priority: pick(['Baja', 'Media', 'Alta', 'Critica'], index + risk),
    employeeName: employee.name,
    department: employee.department,
    building,
    zone,
    createdAt: dateAgo(index + dayOffset),
    summary: `Escenario ficticio para practicar analisis defensivo: ${employee.name} presenta una condicion de ${type.toLowerCase()} en ${building}, zona ${zone}.`,
    objectives: ['Revisar historial del empleado', 'Contrastar horario habitual', 'Validar dispositivo e IP simulada', 'Documentar conclusion'],
    evidences: [
      { label: 'Registro de acceso', value: `${building} / ${zone}` },
      { label: 'IP simulada', value: ip(index + 300) },
      { label: 'Dispositivo', value: pick(devices, index + 4) },
      { label: 'Horario habitual', value: employee.shift }
    ],
    feedback: null
  };
}

let trainingDay = 1;
let trainingScenarios = Array.from({ length: 12 }, (_, index) => buildScenario(index));
let trainingMissions = missionTemplates.map(([title, category, xp], index) => ({
  id: randomUUID(),
  title,
  category,
  xp,
  difficulty: pick(difficulties, index),
  status: index < 2 ? 'in_progress' : 'pending',
  progress: index < 2 ? 40 + index * 20 : 0,
  dueAt: new Date(Date.now() + (index + 2) * 60 * 60 * 1000).toISOString()
}));
let trainingLessons = lessonTemplates.map(([title, summary, minutes], index) => ({
  id: randomUUID(),
  title,
  summary,
  minutes,
  status: index === 0 ? 'completed' : 'available',
  xp: 10 + index * 5
}));
let trainingAchievements = achievementTemplates.map(([title, description], index) => ({
  id: randomUUID(),
  title,
  description,
  badge: `INC-${String(index + 1).padStart(2, '0')}`,
  unlocked: index < 2,
  unlockedAt: index < 2 ? dateAgo(index + 1) : null
}));
let trainingActivity = [
  { id: randomUUID(), timestamp: now(), action: 'Jornada de entrenamiento iniciada', result: 'success', xp: 15 },
  { id: randomUUID(), timestamp: dateAgo(2), action: 'Leccion completada: Control de accesos', result: 'success', xp: 10 }
];
let trainingProfile = {
  level: 7,
  xp: 1480,
  nextLevelXp: 1800,
  precision: 92,
  streakDays: 11,
  simulatedHours: 86,
  casesResolved: 42,
  alertsReviewed: 310,
  accessReviewed: 780,
  averageMinutes: 17,
  difficultyMode: 'Junior',
  specialization: 'Auditoria y control de accesos'
};

function trainingStats() {
  const completedMissions = trainingMissions.filter((mission) => mission.status === 'completed').length;
  const activeScenarios = trainingScenarios.filter((scenario) => scenario.status !== 'completed').length;
  const completedLessons = trainingLessons.filter((lesson) => lesson.status === 'completed').length;
  return {
    activeScenarios,
    completedMissions,
    completedLessons,
    unlockedAchievements: trainingAchievements.filter((achievement) => achievement.unlocked).length,
    dailyObjectives: [
      { label: 'Completar 3 misiones', current: Math.min(3, completedMissions), target: 3 },
      { label: 'Revisar 20 accesos', current: 14 + completedMissions * 2, target: 20 },
      { label: 'Cerrar 1 investigacion', current: trainingScenarios.some((scenario) => scenario.status === 'completed') ? 1 : 0, target: 1 }
    ],
    weeklyObjectives: [
      { label: 'Resolver 25 casos', current: trainingProfile.casesResolved, target: 25 },
      { label: 'Revisar 100 accesos', current: trainingProfile.accessReviewed, target: 100 },
      { label: 'Mantener precision superior al 90%', current: trainingProfile.precision, target: 90 }
    ]
  };
}

function trainingOverview() {
  return {
    day: trainingDay,
    generatedAt: now(),
    analyst: admin,
    profile: trainingProfile,
    stats: trainingStats(),
    campaign: { title: 'Semana de auditoria defensiva', focus: 'Accesos, permisos y trazabilidad', progress: 64 },
    story: { chapter: 'Semana 2 - Confianza del Supervisor SOC', responsibility: 'Validar casos de baja y media prioridad antes de escalar.' },
    missions: trainingMissions,
    scenarios: trainingScenarios,
    lessons: trainingLessons,
    achievements: trainingAchievements,
    activity: trainingActivity.slice(0, 20),
    tutorTips: [
      'Revisa primero el horario habitual antes de decidir.',
      'Compara el dispositivo utilizado con los dispositivos autorizados.',
      'Documenta una conclusion breve y verificable.',
      'Escala si el riesgo, la zona o la repeticion superan tu nivel de acceso.'
    ],
    reports: [
      { period: 'Diario', productivity: 88, errors: 1, recommendation: 'Documentar mas evidencias antes del cierre.' },
      { period: 'Semanal', productivity: 91, errors: 3, recommendation: 'Mantener precision y reducir tiempo promedio.' },
      { period: 'Mensual', productivity: 86, errors: 8, recommendation: 'Practicar escenarios de permisos inconsistentes.' }
    ]
  };
}

function logTraining(action, xp = 0, result = 'success') {
  trainingActivity.unshift({ id: randomUUID(), timestamp: now(), action, result, xp });
  trainingProfile.xp += xp;
  while (trainingProfile.xp >= trainingProfile.nextLevelXp && trainingProfile.level < 100) {
    trainingProfile.level += 1;
    trainingProfile.nextLevelXp += 450;
    trainingActivity.unshift({ id: randomUUID(), timestamp: now(), action: `Nivel ${trainingProfile.level} alcanzado`, result: 'success', xp: 0 });
  }
}

const resources = {
  '/api/employees': employees,
  '/api/access-events': accessEvents,
  '/api/audit-logs': auditLogs,
  '/api/alerts': alerts,
  '/api/incidents': incidents,
  '/api/devices': deviceRows,
  '/api/settings': settings
};

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS'
  });
  res.end(payload);
}

function parseBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => raw += chunk);
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
  });
}

function list(items, url) {
  const page = Number(url.searchParams.get('page') || 1);
  const limit = Number(url.searchParams.get('limit') || 10);
  const search = (url.searchParams.get('search') || '').toLowerCase();
  let filtered = items;
  if (search) filtered = items.filter((item) => JSON.stringify(item).toLowerCase().includes(search));
  return { items: filtered.slice((page - 1) * limit, page * limit), total: filtered.length, page, limit };
}

function group(items, key) {
  return Object.values(items.reduce((acc, item) => {
    const value = item[key] || 'unknown';
    acc[value] ||= { [key]: value, total: 0 };
    acc[value].total += 1;
    return acc;
  }, {}));
}

function metrics(path) {
  if (path === '/api/employees/metrics') {
    return { total: employees.length, active: employees.filter((e) => e.status === 'active').length, connected: employees.filter((e) => e.status === 'connected').length, blocked: employees.filter((e) => e.status === 'blocked').length, suspended: employees.filter((e) => e.status === 'suspended').length, disconnected: employees.filter((e) => e.status !== 'connected').length, byDepartment: group(employees, 'department'), byStatus: group(employees, 'status') };
  }
  if (path === '/api/access-events/metrics') {
    const byHour = Array.from({ length: 24 }, (_, hour) => ({ hour, total: accessEvents.filter((e) => new Date(e.createdAt).getHours() === hour).length, denied: accessEvents.filter((e) => new Date(e.createdAt).getHours() === hour && e.result === 'denied').length }));
    const heatmap = buildings.slice(0, 8).flatMap((building) => [0, 3, 6, 9, 12, 15, 18, 21].map((hour) => ({ building, hour, total: accessEvents.filter((e) => e.building === building && new Date(e.createdAt).getHours() === hour).length })));
    return { byBuilding: group(accessEvents, 'building'), byHour, byZone: group(accessEvents, 'zone'), heatmap, today: accessEvents.length, outsideHours: accessEvents.filter((e) => new Date(e.createdAt).getHours() < 6 || new Date(e.createdAt).getHours() >= 22).length, failed: accessEvents.filter((e) => e.result === 'denied').length, granted: accessEvents.filter((e) => e.result === 'granted').length };
  }
  if (path === '/api/alerts/metrics') return { open: alerts.filter((a) => a.status === 'open').length, critical: alerts.filter((a) => a.priority === 'critical').length, byPriority: group(alerts, 'priority'), byCategory: group(alerts, 'category'), recentCritical: alerts.filter((a) => a.priority === 'critical').slice(0, 6) };
  if (path === '/api/incidents/metrics') return { open: incidents.filter((i) => i.status === 'open').length, inProgress: incidents.filter((i) => i.status === 'in_progress').length, resolved: incidents.filter((i) => i.status === 'resolved').length, closed: incidents.filter((i) => i.status === 'closed').length, byStatus: group(incidents, 'status'), byPriority: group(incidents, 'priority'), recent: incidents.slice(0, 8) };
  if (path === '/api/devices/metrics') return { total: deviceRows.length, byStatus: group(deviceRows, 'status'), byType: group(deviceRows, 'type'), byLocation: group(deviceRows, 'location'), byTypeStatus: Object.values(deviceRows.reduce((acc, item) => { const key = `${item.type}:${item.status}`; acc[key] ||= { type: item.type, status: item.status, total: 0 }; acc[key].total += 1; return acc; }, {})) };
  return {};
}

function publish(event) {
  const realtime = { id: randomUUID(), timestamp: now(), ...event };
  listeners.forEach((res) => res.write(`event: ${realtime.type}\ndata: ${JSON.stringify(realtime)}\n\n`));
}

setInterval(() => {
  const employee = pick(employees, Date.now());
  const alert = { id: randomUUID(), title: 'Actividad simulada nueva', category: 'SOC', priority: pick(priorities, Date.now()), status: 'open', source: 'Motor Local', affectedUser: employee.name, description: 'Evento de laboratorio local.', evidence: {}, createdAt: now(), updatedAt: now() };
  alerts.unshift(alert);
  auditLogs.unshift({ id: randomUUID(), eventType: 'evento simulado', actor: employee.name, target: 'SOC', ipAddress: ip(Date.now()), device: pick(devices, Date.now()), result: 'success', metadata: {}, createdAt: now() });
  publish({ type: 'alert.created', severity: alert.priority === 'critical' ? 'critical' : 'medium', title: alert.title, message: `${alert.affectedUser} - ${alert.source}`, entityId: alert.id, employeeName: employee.name });
}, 5000);

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (req.method === 'OPTIONS') return send(res, 204, {});
  if (url.pathname === '/health') return send(res, 200, { status: 'ok', mode: 'local-memory', timestamp: now() });
  if (url.pathname === '/api/auth/login' && req.method === 'POST') {
    const body = await parseBody(req);
    if (String(body.email || '').toLowerCase() !== admin.email || body.password !== currentPassword) return send(res, 401, { message: 'Credenciales invalidas' });
    admin.lastAccessAt = now();
    admin.authHistory.unshift({ date: admin.lastAccessAt, result: 'success', ipAddress: 'local-memory' });
    return send(res, 200, { accessToken: 'local-token', refreshToken: 'local-refresh-token', user: admin });
  }
  if (url.pathname === '/api/auth/me') return send(res, 200, admin);
  if (url.pathname === '/api/auth/change-password' && req.method === 'POST') {
    const body = await parseBody(req);
    if (body.currentPassword !== currentPassword) return send(res, 401, { message: 'La contrasena actual no es valida' });
    currentPassword = body.newPassword;
    admin.mustChangePassword = false;
    return send(res, 200, { message: 'Contrasena actualizada correctamente.', user: admin });
  }
  if (url.pathname === '/api/auth/complete-onboarding' && req.method === 'POST') {
    admin.onboardingComplete = true;
    return send(res, 200, { message: 'Onboarding completado correctamente.', user: admin });
  }
  if (url.pathname === '/api/auth/training-profile') return send(res, 200, admin);
  if (url.pathname === '/api/audit-logs/recent') return send(res, 200, auditLogs.slice(0, 12));
  if (url.pathname === '/api/reports/security-summary') return send(res, 200, { employees: metrics('/api/employees/metrics'), access: metrics('/api/access-events/metrics'), alerts: metrics('/api/alerts/metrics'), incidents: metrics('/api/incidents/metrics'), devices: metrics('/api/devices/metrics'), recentLogs: auditLogs.slice(0, 20), generatedBy: admin.name });
  if (url.pathname === '/api/training-lab/overview') return send(res, 200, trainingOverview());
  if (url.pathname === '/api/training-lab/day/start' && req.method === 'POST') {
    trainingDay += 1;
    trainingScenarios = Array.from({ length: 12 }, (_, index) => buildScenario(index, trainingDay));
    trainingMissions = missionTemplates.map(([title, category, xp], index) => ({
      id: randomUUID(),
      title,
      category,
      xp,
      difficulty: pick(difficulties, index + trainingDay),
      status: index < 3 ? 'in_progress' : 'pending',
      progress: index < 3 ? 25 + index * 15 : 0,
      dueAt: new Date(Date.now() + (index + 2) * 60 * 60 * 1000).toISOString()
    }));
    logTraining(`Jornada ${trainingDay} generada con escenarios nuevos`, 20);
    publish({ type: 'incident.created', severity: 'medium', title: 'Nueva jornada de laboratorio', message: `Dia ${trainingDay} con misiones SOC simuladas`, entityId: String(trainingDay), employeeName: admin.name });
    return send(res, 200, trainingOverview());
  }
  if (url.pathname.startsWith('/api/training-lab/missions/') && url.pathname.endsWith('/complete') && req.method === 'POST') {
    const id = url.pathname.split('/')[4];
    const mission = trainingMissions.find((item) => item.id === id);
    if (!mission) return send(res, 404, { message: 'Mision no encontrada' });
    mission.status = 'completed';
    mission.progress = 100;
    logTraining(`Mision completada: ${mission.title}`, mission.xp);
    trainingProfile.precision = Math.min(100, trainingProfile.precision + 1);
    return send(res, 200, trainingOverview());
  }
  if (url.pathname.startsWith('/api/training-lab/scenarios/') && url.pathname.endsWith('/start') && req.method === 'POST') {
    const id = url.pathname.split('/')[4];
    const scenario = trainingScenarios.find((item) => item.id === id);
    if (!scenario) return send(res, 404, { message: 'Escenario no encontrado' });
    scenario.status = 'active';
    logTraining(`Escenario iniciado: ${scenario.title}`, 5);
    return send(res, 200, trainingOverview());
  }
  if (url.pathname.startsWith('/api/training-lab/scenarios/') && url.pathname.endsWith('/complete') && req.method === 'POST') {
    const id = url.pathname.split('/')[4];
    const body = await parseBody(req);
    const scenario = trainingScenarios.find((item) => item.id === id);
    if (!scenario) return send(res, 404, { message: 'Escenario no encontrado' });
    scenario.status = 'completed';
    scenario.feedback = {
      decision: body.decision || 'Actividad normal documentada',
      note: body.note || 'Conclusion registrada por el analista.',
      positives: ['Revisaste el contexto del empleado', 'Documentaste una decision verificable'],
      improvements: ['Contrasta siempre permisos y horario antes de cerrar', 'Incluye evidencias clave en la nota final']
    };
    trainingProfile.casesResolved += 1;
    logTraining(`Escenario completado: ${scenario.title}`, 70);
    return send(res, 200, trainingOverview());
  }
  if (url.pathname.startsWith('/api/training-lab/lessons/') && url.pathname.endsWith('/complete') && req.method === 'POST') {
    const id = url.pathname.split('/')[4];
    const lesson = trainingLessons.find((item) => item.id === id);
    if (!lesson) return send(res, 404, { message: 'Leccion no encontrada' });
    lesson.status = 'completed';
    logTraining(`Leccion completada: ${lesson.title}`, lesson.xp);
    return send(res, 200, trainingOverview());
  }
  if (url.pathname === '/api/training-lab/tutor' && req.method === 'POST') {
    const body = await parseBody(req);
    const scenario = trainingScenarios.find((item) => item.id === body.scenarioId) || trainingScenarios.find((item) => item.status !== 'completed');
    const guidance = scenario ? [
      `Observa si ${scenario.employeeName} suele operar en ${scenario.building}.`,
      `Compara el evento con el turno habitual y la zona ${scenario.zone}.`,
      'No cierres el caso sin registrar una conclusion y al menos una evidencia.',
      scenario.risk >= 4 ? 'El riesgo es alto: considera escalar si las evidencias no justifican la actividad.' : 'El riesgo permite investigacion junior antes de escalar.'
    ] : ['Selecciona un escenario activo para recibir orientacion contextual.'];
    logTraining('Consulta al tutor interno registrada', 2);
    return send(res, 200, { guidance, scenarioId: scenario?.id, generatedAt: now() });
  }
  if (url.pathname === '/api/simulator/stream') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'Access-Control-Allow-Origin': '*' });
    res.write(`event: connected\ndata: ${JSON.stringify({ connected: true, timestamp: now() })}\n\n`);
    listeners.add(res);
    req.on('close', () => listeners.delete(res));
    return;
  }
  if (url.pathname.endsWith('/metrics')) return send(res, 200, metrics(url.pathname));
  const resourcePath = Object.keys(resources).find((path) => url.pathname === path || url.pathname.startsWith(`${path}/`));
  if (!resourcePath) return send(res, 404, { message: 'Ruta no encontrada' });
  const rows = resources[resourcePath];
  const id = url.pathname.slice(resourcePath.length + 1);
  if (req.method === 'GET') return send(res, 200, id ? rows.find((item) => item.id === id) : list(rows, url));
  if (req.method === 'POST') {
    const body = await parseBody(req);
    const row = { id: randomUUID(), ...body, createdAt: now(), updatedAt: now() };
    rows.unshift(row);
    return send(res, 201, row);
  }
  if (req.method === 'PATCH') {
    const body = await parseBody(req);
    const index = rows.findIndex((item) => item.id === id);
    if (index < 0) return send(res, 404, { message: 'Registro no encontrado' });
    rows[index] = { ...rows[index], ...body, updatedAt: now() };
    return send(res, 200, rows[index]);
  }
  if (req.method === 'DELETE') {
    const index = rows.findIndex((item) => item.id === id);
    if (index >= 0) rows.splice(index, 1);
    return send(res, 200, { id, deleted: true });
  }
  return send(res, 405, { message: 'Metodo no permitido' });
}).listen(PORT, '0.0.0.0', () => {
  console.log(`INCORP local API listening on http://localhost:${PORT}`);
});
