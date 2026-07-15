import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlertPriority } from '../common/enums';
import { ListQueryDto } from '../common/query.dto';
import { SecurityAlert } from './security-alert.entity';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';

@Injectable()
export class AlertsService {
  constructor(@InjectRepository(SecurityAlert) private readonly alerts: Repository<SecurityAlert>) {}

  async list(query: ListQueryDto) {
    const qb = this.alerts.createQueryBuilder('alert').orderBy('alert.createdAt', 'DESC');
    if (query.priority) qb.andWhere('alert.priority = :priority', { priority: query.priority });
    if (query.status) qb.andWhere('alert.status = :status', { status: query.status });
    if (query.search) qb.andWhere('(alert.title ILIKE :search OR alert.affectedUser ILIKE :search)', { search: `%${query.search}%` });
    const allowedSort = ['createdAt', 'title', 'category', 'priority', 'status', 'source', 'affectedUser'];
    const sortBy = allowedSort.includes(query.sortBy ?? '') ? query.sortBy! : 'createdAt';
    qb.orderBy(`alert.${sortBy}`, query.sortOrder === 'ASC' ? 'ASC' : 'DESC');
    const [items, total] = await qb.skip((query.page - 1) * query.limit).take(query.limit).getManyAndCount();
    return { items, total, page: query.page, limit: query.limit };
  }

  async create(payload: CreateAlertDto | Partial<SecurityAlert>) {
    return this.alerts.save(this.alerts.create(payload));
  }

  async findOne(id: string) {
    const alert = await this.alerts.findOne({ where: { id } });
    if (!alert) throw new NotFoundException('Alerta no encontrada');
    return alert;
  }

  async update(id: string, dto: UpdateAlertDto) {
    const alert = await this.findOne(id);
    Object.assign(alert, dto);
    return this.alerts.save(alert);
  }

  async remove(id: string) {
    const alert = await this.findOne(id);
    await this.alerts.remove(alert);
    return { id, deleted: true };
  }

  async metrics() {
    const [open, critical] = await Promise.all([
      this.alerts.count({ where: { status: 'open' } }),
      this.alerts.count({ where: { priority: AlertPriority.Critical, status: 'open' } })
    ]);
    const byPriority = await this.alerts
      .createQueryBuilder('alert')
      .select('alert.priority', 'priority')
      .addSelect('COUNT(*)', 'total')
      .groupBy('alert.priority')
      .getRawMany();
    const byCategory = await this.alerts
      .createQueryBuilder('alert')
      .select('alert.category', 'category')
      .addSelect('COUNT(*)', 'total')
      .groupBy('alert.category')
      .orderBy('total', 'DESC')
      .limit(8)
      .getRawMany();
    const recentCritical = await this.alerts.find({
      where: { priority: AlertPriority.Critical },
      order: { createdAt: 'DESC' },
      take: 6
    });
    return { open, critical, byPriority, byCategory, recentCritical };
  }
}
