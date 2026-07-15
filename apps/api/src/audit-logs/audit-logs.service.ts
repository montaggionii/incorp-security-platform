import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ListQueryDto } from '../common/query.dto';
import { AuditLog } from './audit-log.entity';
import { CreateAuditLogDto } from './dto/create-audit-log.dto';
import { UpdateAuditLogDto } from './dto/update-audit-log.dto';

@Injectable()
export class AuditLogsService {
  constructor(@InjectRepository(AuditLog) private readonly logs: Repository<AuditLog>) {}

  async list(query: ListQueryDto) {
    const qb = this.logs.createQueryBuilder('log').orderBy('log.createdAt', 'DESC');
    if (query.search) {
      qb.andWhere('(log.actor ILIKE :search OR log.eventType ILIKE :search OR log.target ILIKE :search)', {
        search: `%${query.search}%`
      });
    }
    if (query.status) qb.andWhere('log.result = :result', { result: query.status });
    const allowedSort = ['createdAt', 'eventType', 'actor', 'target', 'ipAddress', 'result'];
    const sortBy = allowedSort.includes(query.sortBy ?? '') ? query.sortBy! : 'createdAt';
    qb.orderBy(`log.${sortBy}`, query.sortOrder === 'ASC' ? 'ASC' : 'DESC');
    const [items, total] = await qb.skip((query.page - 1) * query.limit).take(query.limit).getManyAndCount();
    return { items, total, page: query.page, limit: query.limit };
  }

  async create(payload: CreateAuditLogDto | Partial<AuditLog>) {
    return this.logs.save(this.logs.create(payload));
  }

  async findOne(id: string) {
    const log = await this.logs.findOne({ where: { id } });
    if (!log) throw new NotFoundException('Log no encontrado');
    return log;
  }

  async update(id: string, dto: UpdateAuditLogDto) {
    const log = await this.findOne(id);
    Object.assign(log, dto);
    return this.logs.save(log);
  }

  async remove(id: string) {
    const log = await this.findOne(id);
    await this.logs.remove(log);
    return { id, deleted: true };
  }

  recent(limit = 12) {
    return this.logs.find({ order: { createdAt: 'DESC' }, take: limit });
  }
}
