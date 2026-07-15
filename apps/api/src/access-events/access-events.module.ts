import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessEvent } from './access-event.entity';
import { Employee } from '../employees/employee.entity';
import { AccessEventsController } from './access-events.controller';
import { AccessEventsService } from './access-events.service';

@Module({
  imports: [TypeOrmModule.forFeature([AccessEvent, Employee])],
  controllers: [AccessEventsController],
  providers: [AccessEventsService],
  exports: [AccessEventsService, TypeOrmModule]
})
export class AccessEventsModule {}
