export enum AccessLevel {
  Public = 1,
  Administrative = 2,
  Servers = 3,
  Cctv = 4,
  Full = 5
}

export enum EmployeeStatus {
  Active = 'active',
  Connected = 'connected',
  Blocked = 'blocked',
  Suspended = 'suspended',
  OnLeave = 'on_leave'
}

export enum AlertPriority {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
  Critical = 'critical'
}

export enum IncidentStatus {
  Open = 'open',
  InProgress = 'in_progress',
  Resolved = 'resolved',
  Closed = 'closed'
}

export enum AccessResult {
  Granted = 'granted',
  Denied = 'denied',
  Escalated = 'escalated'
}
