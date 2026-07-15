import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ListQueryDto } from '../common/query.dto';
import { Device } from './device.entity';
import { CreateDeviceDto } from './dto/create-device.dto';
import { UpdateDeviceDto } from './dto/update-device.dto';

@Injectable()
export class DevicesService {
  constructor(@InjectRepository(Device) private readonly devices: Repository<Device>) {}

  async list(query: ListQueryDto) {
    const qb = this.devices.createQueryBuilder('device').orderBy('device.lastSeenAt', 'DESC');
    if (query.status) qb.andWhere('device.status = :status', { status: query.status });
    if (query.search) qb.andWhere('(device.name ILIKE :search OR device.owner ILIKE :search OR device.assetTag ILIKE :search)', { search: `%${query.search}%` });
    const allowedSort = ['lastSeenAt', 'assetTag', 'name', 'type', 'owner', 'operatingSystem', 'ipAddress', 'location', 'status'];
    const sortBy = allowedSort.includes(query.sortBy ?? '') ? query.sortBy! : 'lastSeenAt';
    qb.orderBy(`device.${sortBy}`, query.sortOrder === 'ASC' ? 'ASC' : 'DESC');
    const [items, total] = await qb.skip((query.page - 1) * query.limit).take(query.limit).getManyAndCount();
    return { items, total, page: query.page, limit: query.limit };
  }

  async create(payload: CreateDeviceDto | Partial<Device>) {
    return this.devices.save(this.devices.create({ ...payload, lastSeenAt: new Date() }));
  }

  async findOne(id: string) {
    const device = await this.devices.findOne({ where: { id } });
    if (!device) throw new NotFoundException('Dispositivo no encontrado');
    return device;
  }

  async update(id: string, dto: UpdateDeviceDto) {
    const device = await this.findOne(id);
    Object.assign(device, dto);
    return this.devices.save(device);
  }

  async remove(id: string) {
    const device = await this.findOne(id);
    await this.devices.remove(device);
    return { id, deleted: true };
  }

  async metrics() {
    const total = await this.devices.count();
    const byStatus = await this.devices
      .createQueryBuilder('device')
      .select('device.status', 'status')
      .addSelect('COUNT(*)', 'total')
      .groupBy('device.status')
      .getRawMany();
    const byType = await this.devices
      .createQueryBuilder('device')
      .select('device.type', 'type')
      .addSelect('COUNT(*)', 'total')
      .groupBy('device.type')
      .orderBy('total', 'DESC')
      .getRawMany();
    const byTypeStatus = await this.devices
      .createQueryBuilder('device')
      .select('device.type', 'type')
      .addSelect('device.status', 'status')
      .addSelect('COUNT(*)', 'total')
      .groupBy('device.type')
      .addGroupBy('device.status')
      .orderBy('device.type', 'ASC')
      .getRawMany();
    const byLocation = await this.devices
      .createQueryBuilder('device')
      .select('device.location', 'location')
      .addSelect('COUNT(*)', 'total')
      .groupBy('device.location')
      .orderBy('total', 'DESC')
      .getRawMany();
    return { total, byStatus, byType, byTypeStatus, byLocation };
  }
}
