import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IncidentStatus } from '../common/enums';
import { ListQueryDto } from '../common/query.dto';
import { Incident } from './incident.entity';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { UpdateIncidentDto } from './dto/update-incident.dto';

@Injectable()
export class IncidentsService {
  constructor(@InjectRepository(Incident) private readonly incidents: Repository<Incident>) {}

  async list(query: ListQueryDto) {
    const qb = this.incidents.createQueryBuilder('incident').orderBy('incident.updatedAt', 'DESC');
    if (query.priority) qb.andWhere('incident.priority = :priority', { priority: query.priority });
    if (query.status) qb.andWhere('incident.status = :status', { status: query.status });
    if (query.search) qb.andWhere('(incident.title ILIKE :search OR incident.assignedTo ILIKE :search)', { search: `%${query.search}%` });
    const allowedSort = ['createdAt', 'updatedAt', 'title', 'status', 'priority', 'assignedTo', 'reporter'];
    const sortBy = allowedSort.includes(query.sortBy ?? '') ? query.sortBy! : 'updatedAt';
    qb.orderBy(`incident.${sortBy}`, query.sortOrder === 'ASC' ? 'ASC' : 'DESC');
    const [items, total] = await qb.skip((query.page - 1) * query.limit).take(query.limit).getManyAndCount();
    return { items, total, page: query.page, limit: query.limit };
  }

  async create(dto: CreateIncidentDto, reporter = 'Anthony Montaggioni') {
    return this.incidents.save(this.incidents.create({ ...dto, reporter, comments: [] }));
  }

  async update(id: string, dto: UpdateIncidentDto, author = 'Anthony Montaggioni') {
    const incident = await this.incidents.findOne({ where: { id } });
    if (!incident) throw new NotFoundException('Incidente no encontrado');
    if (dto.title) incident.title = dto.title;
    if (dto.status) incident.status = dto.status;
    if (dto.priority) incident.priority = dto.priority;
    if (dto.assignedTo) incident.assignedTo = dto.assignedTo;
    if (dto.description) incident.description = dto.description;
    if (dto.comment) {
      incident.comments = [
        ...incident.comments,
        { author, message: dto.comment, createdAt: new Date().toISOString() }
      ];
    }
    return this.incidents.save(incident);
  }

  async remove(id: string) {
    const incident = await this.incidents.findOne({ where: { id } });
    if (!incident) throw new NotFoundException('Incidente no encontrado');
    await this.incidents.remove(incident);
    return { id, deleted: true };
  }

  async metrics() {
    const [open, inProgress, resolved, closed] = await Promise.all([
      this.incidents.count({ where: { status: IncidentStatus.Open } }),
      this.incidents.count({ where: { status: IncidentStatus.InProgress } }),
      this.incidents.count({ where: { status: IncidentStatus.Resolved } }),
      this.incidents.count({ where: { status: IncidentStatus.Closed } })
    ]);
    const byStatus = await this.incidents
      .createQueryBuilder('incident')
      .select('incident.status', 'status')
      .addSelect('COUNT(*)', 'total')
      .groupBy('incident.status')
      .getRawMany();
    const byPriority = await this.incidents
      .createQueryBuilder('incident')
      .select('incident.priority', 'priority')
      .addSelect('COUNT(*)', 'total')
      .groupBy('incident.priority')
      .getRawMany();
    const recent = await this.incidents.find({ order: { updatedAt: 'DESC' }, take: 8 });
    return { open, inProgress, resolved, closed, byStatus, byPriority, recent };
  }
}
