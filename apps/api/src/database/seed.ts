import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module';
import { Employee } from '../employees/employee.entity';
import { AccessEvent } from '../access-events/access-event.entity';
import { AuditLog } from '../audit-logs/audit-log.entity';
import { SecurityAlert } from '../alerts/security-alert.entity';
import { Incident } from '../incidents/incident.entity';
import { Device } from '../devices/device.entity';
import { Setting } from '../settings/setting.entity';
import { buildAccessEvents, buildAlerts, buildAuditLogs, buildDevices, buildEmployees, buildIncidents } from './seed-data';

async function run() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const dataSource = app.get(DataSource);

  await dataSource.transaction(async (manager) => {
    await manager.createQueryBuilder().delete().from(AccessEvent).execute();
    await manager.createQueryBuilder().delete().from(AuditLog).execute();
    await manager.createQueryBuilder().delete().from(SecurityAlert).execute();
    await manager.createQueryBuilder().delete().from(Incident).execute();
    await manager.createQueryBuilder().delete().from(Device).execute();
    await manager.createQueryBuilder().delete().from(Setting).execute();
    await manager.createQueryBuilder().delete().from(Employee).execute();

    const employees = await manager.save(Employee, manager.create(Employee, buildEmployees()));
    await manager.save(Device, manager.create(Device, buildDevices(employees)));
    await manager.save(AccessEvent, manager.create(AccessEvent, buildAccessEvents(employees)));
    await manager.save(AuditLog, manager.create(AuditLog, buildAuditLogs(employees)));
    await manager.save(SecurityAlert, manager.create(SecurityAlert, buildAlerts(employees)));
    await manager.save(Incident, manager.create(Incident, buildIncidents()));
    await manager.save(
      Setting,
      manager.create(Setting, [
        { key: 'session_timeout_minutes', label: 'Tiempo de sesion', value: '30', category: 'Identidad' },
        { key: 'failed_login_threshold', label: 'Umbral de logins fallidos', value: '5', category: 'Alertas' },
        { key: 'restricted_zone_review', label: 'Revision de zonas restringidas', value: 'enabled', category: 'Accesos' },
        { key: 'report_logo_header', label: 'Logo en reportes', value: 'enabled', category: 'Reportes' }
      ])
    );
  });

  await app.close();
  console.log('Seed completado: 271 empleados, 150 dispositivos, 10 000 accesos, 15 000 logs, 800 incidentes y 400 alertas generados.');
}

void run();
