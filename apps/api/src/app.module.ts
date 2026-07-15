import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { EmployeesModule } from './employees/employees.module';
import { AccessEventsModule } from './access-events/access-events.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { AlertsModule } from './alerts/alerts.module';
import { IncidentsModule } from './incidents/incidents.module';
import { ReportsModule } from './reports/reports.module';
import { DevicesModule } from './devices/devices.module';
import { SimulatorModule } from './simulator/simulator.module';
import { SettingsModule } from './settings/settings.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '../../.env'] }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>('DATABASE_URL');
        const sslEnabled = config.get<string>('DATABASE_SSL', 'false') === 'true';
        return {
          type: 'postgres',
          ...(databaseUrl
            ? { url: databaseUrl }
            : {
                host: config.get<string>('DATABASE_HOST', 'localhost'),
                port: config.get<number>('DATABASE_PORT', 5432),
                username: config.get<string>('DATABASE_USER', 'incorp'),
                password: config.get<string>('DATABASE_PASSWORD', 'incorp_secure_password'),
                database: config.get<string>('DATABASE_NAME', 'incorp_security')
              }),
          ssl: sslEnabled ? { rejectUnauthorized: false } : false,
          autoLoadEntities: true,
          synchronize: config.get<string>('DATABASE_SYNCHRONIZE', config.get<string>('NODE_ENV') !== 'production' ? 'true' : 'false') === 'true',
          logging: config.get<string>('NODE_ENV') === 'development' ? ['error', 'warn'] : ['error']
        };
      }
    }),
    AuthModule,
    EmployeesModule,
    AccessEventsModule,
    AuditLogsModule,
    AlertsModule,
    IncidentsModule,
    ReportsModule,
    DevicesModule,
    SettingsModule,
    SimulatorModule
  ],
  controllers: [HealthController]
})
export class AppModule {}
