export const JUNIOR_CYBERSECURITY_PERMISSIONS = [
  'logs:read',
  'logs:write',
  'users:read',
  'users:write',
  'users:block',
  'access:read',
  'access:write',
  'alerts:read',
  'alerts:write',
  'incidents:create',
  'incidents:update',
  'reports:generate',
  'devices:read',
  'devices:write',
  'settings:read'
] as const;

export type Permission = (typeof JUNIOR_CYBERSECURITY_PERMISSIONS)[number] | 'settings:write' | 'critical:delete';
