import { Injectable } from '@nestjs/common';
import { AlertsService } from '../alerts/alerts.service';
import { AccessEventsService } from '../access-events/access-events.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { DevicesService } from '../devices/devices.service';
import { EmployeesService } from '../employees/employees.service';
import { IncidentsService } from '../incidents/incidents.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly employees: EmployeesService,
    private readonly accessEvents: AccessEventsService,
    private readonly alerts: AlertsService,
    private readonly auditLogs: AuditLogsService,
    private readonly incidents: IncidentsService,
    private readonly devices: DevicesService
  ) {}

  async securitySummary(from?: string, to?: string) {
    const [employees, access, alerts, incidents, devices, recentLogs] = await Promise.all([
      this.employees.metrics(),
      this.accessEvents.metrics(),
      this.alerts.metrics(),
      this.incidents.metrics(),
      this.devices.metrics(),
      this.auditLogs.recent(20)
    ]);

    return {
      generatedAt: new Date().toISOString(),
      period: { from: from ?? null, to: to ?? null },
      generatedBy: 'Anthony Montaggioni',
      scope: 'Revision operativa de seguridad, accesos, alertas e incidentes',
      employees,
      access,
      alerts,
      incidents,
      devices,
      recentLogs
    };
  }
}
