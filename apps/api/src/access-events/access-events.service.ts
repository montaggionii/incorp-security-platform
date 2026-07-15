import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { AccessResult } from '../common/enums';
import { ListQueryDto } from '../common/query.dto';
import { Employee } from '../employees/employee.entity';
import { AccessEvent } from './access-event.entity';
import { CreateAccessEventDto } from './dto/create-access-event.dto';
import { UpdateAccessEventDto } from './dto/update-access-event.dto';

@Injectable()
export class AccessEventsService {
  constructor(
    @InjectRepository(AccessEvent) private readonly events: Repository<AccessEvent>,
    @InjectRepository(Employee) private readonly employees: Repository<Employee>
  ) {}

  async list(query: ListQueryDto) {
    const qb = this.events.createQueryBuilder('event').orderBy('event.createdAt', 'DESC');
    if (query.search) qb.andWhere('event.employeeName ILIKE :search', { search: `%${query.search}%` });
    if (query.building) qb.andWhere('event.building = :building', { building: query.building });
    if (query.status) qb.andWhere('event.result = :result', { result: query.status });
    const allowedSort = ['createdAt', 'employeeName', 'building', 'zone', 'result', 'ipAddress'];
    const sortBy = allowedSort.includes(query.sortBy ?? '') ? query.sortBy! : 'createdAt';
    qb.orderBy(`event.${sortBy}`, query.sortOrder === 'ASC' ? 'ASC' : 'DESC');
    const [items, total] = await qb.skip((query.page - 1) * query.limit).take(query.limit).getManyAndCount();
    return { items, total, page: query.page, limit: query.limit };
  }

  async create(payload: CreateAccessEventDto | Partial<AccessEvent>) {
    const employeeId = 'employeeId' in payload ? payload.employeeId : undefined;
    const employee = employeeId ? (await this.employees.findOne({ where: { id: employeeId } })) ?? undefined : undefined;
    const { employeeId: _employeeId, ...eventPayload } = payload as CreateAccessEventDto;
    return this.events.save(this.events.create({ ...eventPayload, employee }));
  }

  async findOne(id: string) {
    const event = await this.events.findOne({ where: { id } });
    if (!event) throw new NotFoundException('Acceso no encontrado');
    return event;
  }

  async update(id: string, dto: UpdateAccessEventDto) {
    const event = await this.findOne(id);
    Object.assign(event, dto);
    return this.events.save(event);
  }

  async remove(id: string) {
    const event = await this.findOne(id);
    await this.events.remove(event);
    return { id, deleted: true };
  }

  async metrics() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const byBuilding = await this.events
      .createQueryBuilder('event')
      .select('event.building', 'building')
      .addSelect('COUNT(*)', 'total')
      .groupBy('event.building')
      .getRawMany();
    const byHour = await this.events
      .createQueryBuilder('event')
      .select('EXTRACT(HOUR FROM event."createdAt")', 'hour')
      .addSelect('COUNT(*)', 'total')
      .addSelect(`SUM(CASE WHEN event.result = '${AccessResult.Denied}' THEN 1 ELSE 0 END)`, 'denied')
      .groupBy('hour')
      .orderBy('hour', 'ASC')
      .getRawMany();
    const byZone = await this.events
      .createQueryBuilder('event')
      .select('event.building', 'building')
      .addSelect('event.zone', 'zone')
      .addSelect('COUNT(*)', 'total')
      .groupBy('event.building')
      .addGroupBy('event.zone')
      .orderBy('total', 'DESC')
      .limit(12)
      .getRawMany();
    const heatmap = await this.events
      .createQueryBuilder('event')
      .select('event.building', 'building')
      .addSelect('EXTRACT(HOUR FROM event."createdAt")', 'hour')
      .addSelect('COUNT(*)', 'total')
      .groupBy('event.building')
      .addGroupBy('hour')
      .orderBy('event.building', 'ASC')
      .addOrderBy('hour', 'ASC')
      .getRawMany();
    const [todayCount, failed, granted, outsideHours] = await Promise.all([
      this.events.count({ where: { createdAt: MoreThanOrEqual(today) } }),
      this.events.count({ where: { result: AccessResult.Denied } }),
      this.events.count({ where: { result: AccessResult.Granted } }),
      this.events
        .createQueryBuilder('event')
        .where('EXTRACT(HOUR FROM event."createdAt") < 6 OR EXTRACT(HOUR FROM event."createdAt") >= 22')
        .getCount()
    ]);
    return { byBuilding, byHour, byZone, heatmap, today: todayCount, outsideHours, failed, granted };
  }
}
