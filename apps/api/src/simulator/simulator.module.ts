import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessEvent } from '../access-events/access-event.entity';
import { AuditLog } from '../audit-logs/audit-log.entity';
import { SecurityAlert } from '../alerts/security-alert.entity';
import { Device } from '../devices/device.entity';
import { Employee } from '../employees/employee.entity';
import { Incident } from '../incidents/incident.entity';
import { SimulatorController } from './simulator.controller';
import { SimulatorService } from './simulator.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Employee, AccessEvent, AuditLog, SecurityAlert, Device, Incident]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET', 'development-secret')
      })
    })
  ],
  controllers: [SimulatorController],
  providers: [SimulatorService]
})
export class SimulatorModule {}
