import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { AccessEvent } from '../access-events/access-event.entity';
import { AuditLog } from '../audit-logs/audit-log.entity';
import { SecurityAlert } from '../alerts/security-alert.entity';
import { AlertPriority, AccessResult, EmployeeStatus, IncidentStatus } from '../common/enums';
import { Device } from '../devices/device.entity';
import { Employee } from '../employees/employee.entity';
import { Incident } from '../incidents/incident.entity';
import { browsers, devices, ip, operatingSystems, pick, zones } from '../database/seed-data';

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

@Injectable()
export class SimulatorService {
  private readonly logger = new Logger(SimulatorService.name);
  private readonly listeners = new Set<(event: RealtimeEvent) => void>();
  private tick = 0;

  constructor(
    @InjectRepository(Employee) private readonly employees: Repository<Employee>,
    @InjectRepository(AccessEvent) private readonly accessEvents: Repository<AccessEvent>,
    @InjectRepository(AuditLog) private readonly auditLogs: Repository<AuditLog>,
    @InjectRepository(SecurityAlert) private readonly alerts: Repository<SecurityAlert>,
    @InjectRepository(Device) private readonly deviceRepo: Repository<Device>,
    @InjectRepository(Incident) private readonly incidents: Repository<Incident>
  ) {}

  subscribe(listener: (event: RealtimeEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private publish(event: Omit<RealtimeEvent, 'id' | 'timestamp'>) {
    const realtimeEvent = {
      ...event,
      id: `rt-${Date.now()}-${this.tick}`,
      timestamp: new Date().toISOString()
    };
    this.listeners.forEach((listener) => listener(realtimeEvent));
  }

  @Interval(5000)
  async generateActivity() {
    const total = await this.employees.count();
    if (!total) return;
    const [employee] = await this.employees.find({ skip: this.tick % total, take: 1, order: { employeeCode: 'ASC' } });
    if (!employee) return;

    const zone = pick(zones, this.tick);
    const sensitiveZone = ['Data Center', 'CCTV', 'Direccion', 'Tesoreria'].includes(zone.zone);
    const failedBurst = this.tick % 7 === 0;
    const denied = failedBurst || (employee.accessLevel < 4 && sensitiveZone);
    const accessPayload: DeepPartial<AccessEvent> = {
      employee,
      employeeName: employee.name,
      door: zone.door,
      building: zone.building,
      zone: zone.zone,
      result: denied ? AccessResult.Denied : AccessResult.Granted,
      ipAddress: ip(this.tick + 300),
      browser: pick(browsers, this.tick),
      operatingSystem: pick(operatingSystems, this.tick),
      location: 'Santo Domingo, Republica Dominicana',
      status: denied ? 'Acceso denegado por nivel insuficiente' : 'Acceso validado'
    };
    const access = await this.accessEvents.save(accessPayload);
    this.publish({
      type: 'access.created',
      severity: denied ? 'high' : 'info',
      title: denied ? 'Acceso denegado' : 'Nuevo acceso validado',
      message: `${employee.name} - ${zone.building} / ${zone.zone}`,
      entityId: access.id,
      employeeName: employee.name,
      building: zone.building,
      zone: zone.zone,
      metadata: { result: access.result, ipAddress: access.ipAddress }
    });

    const logPayload: DeepPartial<AuditLog> = {
      eventType: failedBurst ? 'login fallido' : denied ? 'acceso a zona restringida' : 'login exitoso',
      actor: employee.name,
      target: zone.zone,
      ipAddress: ip(this.tick + 310),
      device: pick(devices, this.tick),
      result: denied ? 'warning' : 'success',
      metadata: { simulator: true, building: zone.building }
    };
    const log = await this.auditLogs.save(logPayload);
    this.publish({
      type: failedBurst ? 'auth.failed' : 'log.created',
      severity: failedBurst ? 'high' : denied ? 'medium' : 'low',
      title: failedBurst ? 'Intento fallido de autenticacion' : 'Nuevo registro de auditoria',
      message: `${log.eventType} - ${employee.name}`,
      entityId: log.id,
      employeeName: employee.name,
      building: zone.building,
      zone: zone.zone,
      metadata: { ipAddress: log.ipAddress, device: log.device }
    });

    if (this.tick % 3 === 0) {
      employee.status = EmployeeStatus.Connected;
      employee.lastAccessAt = new Date();
      employee.lastIpAddress = ip(this.tick + 330);
      employee.lastDevice = pick(devices, this.tick + 1);
      await this.employees.save(employee);
      this.publish({
        type: 'employee.connected',
        severity: 'info',
        title: 'Usuario conectado',
        message: `${employee.name} inicio una sesion corporativa.`,
        entityId: employee.id,
        employeeName: employee.name,
        metadata: { status: employee.status, ipAddress: employee.lastIpAddress }
      });
    }

    if (denied || this.tick % 4 === 0) {
      const alertPayload: DeepPartial<SecurityAlert> = {
        title: failedBurst ? 'Multiples intentos fallidos' : denied ? 'Acceso a zona restringida' : 'Cambio de dispositivo',
        category: failedBurst ? 'Autenticacion' : denied ? 'Fisico' : 'Endpoint',
        priority: denied ? AlertPriority.Critical : failedBurst ? AlertPriority.High : AlertPriority.Medium,
        status: 'open',
        source: denied ? 'Control de Acceso' : failedBurst ? 'IAM' : 'EDR',
        affectedUser: employee.name,
        description: 'Evento generado por el simulador para practica de monitoreo y triage.',
        evidence: { zone: zone.zone, ipAddress: ip(this.tick + 320), simulator: true }
      };
      const alert = await this.alerts.save(alertPayload);
      this.publish({
        type: 'alert.created',
        severity: alert.priority === AlertPriority.Critical ? 'critical' : 'high',
        title: alert.title,
        message: `${alert.affectedUser} - ${alert.source}`,
        entityId: alert.id,
        employeeName: employee.name,
        building: zone.building,
        zone: zone.zone,
        metadata: { priority: alert.priority, category: alert.category }
      });
    }

    if (denied && this.tick % 5 === 0) {
      const incidentPayload: DeepPartial<Incident> = {
        title: failedBurst ? 'Investigacion por multiples logins fallidos' : 'Investigacion por acceso restringido',
        status: IncidentStatus.Open,
        priority: failedBurst ? AlertPriority.High : AlertPriority.Critical,
        assignedTo: 'Anthony Montaggioni',
        reporter: 'Motor de Simulacion INCORP',
        description: `Caso generado automaticamente para revisar actividad de ${employee.name} en ${zone.zone}.`,
        comments: [
          {
            author: 'Sistema INCORP',
            message: 'Caso generado por regla de simulacion defensiva.',
            createdAt: new Date().toISOString()
          }
        ]
      };
      const incident = await this.incidents.save(incidentPayload);
      this.publish({
        type: 'incident.created',
        severity: incident.priority === AlertPriority.Critical ? 'critical' : 'high',
        title: 'Nuevo incidente abierto',
        message: incident.title,
        entityId: incident.id,
        employeeName: employee.name,
        building: zone.building,
        zone: zone.zone,
        metadata: { priority: incident.priority, status: incident.status }
      });
    }

    if (failedBurst && this.tick % 14 === 0) {
      employee.status = EmployeeStatus.Blocked;
      await this.employees.save(employee);
      const blockLogPayload: DeepPartial<AuditLog> = {
        eventType: 'bloqueo automatico',
        actor: 'Motor de Simulacion INCORP',
        target: employee.name,
        ipAddress: ip(this.tick + 340),
        device: 'IAM Policy Engine',
        result: 'warning',
        metadata: { previousStatus: EmployeeStatus.Connected, newStatus: EmployeeStatus.Blocked, reason: 'failed_login_threshold' }
      };
      const blockLog = await this.auditLogs.save(blockLogPayload);
      this.publish({
        type: 'employee.blocked',
        severity: 'critical',
        title: 'Bloqueo automatico',
        message: `${employee.name} fue bloqueado por intentos fallidos repetidos.`,
        entityId: employee.id,
        employeeName: employee.name,
        metadata: { logId: blockLog.id, reason: 'failed_login_threshold' }
      });
    }

    await this.deviceRepo.update({ owner: employee.name }, { lastSeenAt: new Date() });
    if (this.tick % 6 === 0) {
      const statusLogPayload: DeepPartial<AuditLog> = {
        eventType: 'cambio de estado de dispositivo',
        actor: 'Motor de Simulacion INCORP',
        target: employee.lastDevice ?? pick(devices, this.tick),
        ipAddress: ip(this.tick + 350),
        device: 'EDR',
        result: 'success',
        metadata: { newStatus: 'healthy', simulator: true }
      };
      const statusLog = await this.auditLogs.save(statusLogPayload);
      this.publish({
        type: 'status.changed',
        severity: 'low',
        title: 'Cambio de estado',
        message: `Dispositivo actualizado para ${employee.name}.`,
        entityId: statusLog.id,
        employeeName: employee.name,
        metadata: { device: statusLog.target }
      });
    }
    this.tick += 1;
    this.logger.debug(`Actividad simulada para ${employee.name}`);
  }
}
