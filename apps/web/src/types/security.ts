export type EmployeeStatus = 'active' | 'connected' | 'blocked' | 'suspended' | 'on_leave';
export type AlertPriority = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type AccessResult = 'granted' | 'denied' | 'escalated';

export type SessionRecord = {
  id: string;
  startedAt: string;
  endedAt?: string;
  ipAddress: string;
  device: string;
  browser: string;
  operatingSystem: string;
  result: 'success' | 'failed';
};

export type Employee = {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  photoUrl: string;
  position: string;
  department: string;
  accessLevel: 1 | 2 | 3 | 4 | 5;
  status: EmployeeStatus;
  shift: string;
  supervisor: string;
  hiredAt: string;
  lastAccessAt: string;
  lastIpAddress: string;
  lastDevice: string;
  permissions: string[];
  sessions: SessionRecord[];
  registeredDevices: string[];
};

export type AccessEvent = {
  id: string;
  employeeName: string;
  door: string;
  building: string;
  zone: string;
  result: AccessResult;
  ipAddress: string;
  browser: string;
  operatingSystem: string;
  location: string;
  status: string;
  createdAt: string;
};

export type AuditLog = {
  id: string;
  eventType: string;
  actor: string;
  target: string;
  ipAddress: string;
  device: string;
  result: string;
  createdAt: string;
};

export type SecurityAlert = {
  id: string;
  title: string;
  category: string;
  priority: AlertPriority;
  status: 'open' | 'reviewing' | 'closed';
  source: string;
  affectedUser: string;
  description: string;
  createdAt: string;
};

export type Incident = {
  id: string;
  title: string;
  status: IncidentStatus;
  priority: AlertPriority;
  assignedTo: string;
  reporter: string;
  description: string;
  comments: { author: string; message: string; createdAt: string }[];
  createdAt: string;
  updatedAt: string;
};

export type Device = {
  id: string;
  assetTag: string;
  name: string;
  type: string;
  owner: string;
  operatingSystem: string;
  ipAddress: string;
  location: string;
  status: 'healthy' | 'warning' | 'quarantined' | 'offline';
  lastSeenAt: string;
};

export type Setting = {
  id: string;
  key: string;
  label: string;
  value: string;
  category: string;
  sensitive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type RealtimeEvent = {
  id: string;
  type:
    | 'access.created'
    | 'auth.failed'
    | 'employee.connected'
    | 'employee.blocked'
    | 'alert.created'
    | 'incident.created'
    | 'status.changed'
    | 'log.created';
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  timestamp: string;
  entityId?: string;
  employeeName?: string;
  building?: string;
  zone?: string;
  metadata?: Record<string, unknown>;
};

export type TrainingMission = {
  id: string;
  title: string;
  category: string;
  xp: number;
  difficulty: string;
  status: 'pending' | 'in_progress' | 'completed';
  progress: number;
  dueAt: string;
};

export type TrainingScenario = {
  id: string;
  day: number;
  title: string;
  type: string;
  status: 'pending' | 'active' | 'completed';
  difficulty: string;
  risk: number;
  priority: string;
  employeeName: string;
  department: string;
  building: string;
  zone: string;
  createdAt: string;
  summary: string;
  objectives: string[];
  evidences: { label: string; value: string }[];
  feedback?: {
    decision: string;
    note: string;
    positives: string[];
    improvements: string[];
  } | null;
};

export type TrainingLesson = {
  id: string;
  title: string;
  summary: string;
  minutes: number;
  status: 'available' | 'completed';
  xp: number;
};

export type TrainingAchievement = {
  id: string;
  title: string;
  description: string;
  badge: string;
  unlocked: boolean;
  unlockedAt?: string | null;
};

export type TrainingOverview = {
  day: number;
  generatedAt: string;
  profile: {
    level: number;
    xp: number;
    nextLevelXp: number;
    precision: number;
    streakDays: number;
    simulatedHours: number;
    casesResolved: number;
    alertsReviewed: number;
    accessReviewed: number;
    averageMinutes: number;
    difficultyMode: string;
    specialization: string;
  };
  stats: {
    activeScenarios: number;
    completedMissions: number;
    completedLessons: number;
    unlockedAchievements: number;
    dailyObjectives: { label: string; current: number; target: number }[];
    weeklyObjectives: { label: string; current: number; target: number }[];
  };
  campaign: { title: string; focus: string; progress: number };
  story: { chapter: string; responsibility: string };
  missions: TrainingMission[];
  scenarios: TrainingScenario[];
  lessons: TrainingLesson[];
  achievements: TrainingAchievement[];
  activity: { id: string; timestamp: string; action: string; result: string; xp: number }[];
  tutorTips: string[];
  reports: { period: string; productivity: number; errors: number; recommendation: string }[];
};
