import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { EmployeesModule } from '../employees/employees.module';
import { AccessEventsModule } from '../access-events/access-events.module';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { AlertsModule } from '../alerts/alerts.module';
import { IncidentsModule } from '../incidents/incidents.module';
import { DevicesModule } from '../devices/devices.module';

@Module({
  imports: [EmployeesModule, AccessEventsModule, AuditLogsModule, AlertsModule, IncidentsModule, DevicesModule],
  controllers: [ReportsController],
  providers: [ReportsService]
})
export class ReportsModule {}
