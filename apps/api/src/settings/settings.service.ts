import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { ListQueryDto } from '../common/query.dto';
import { CreateSettingDto } from './dto/create-setting.dto';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { Setting } from './setting.entity';

@Injectable()
export class SettingsService {
  constructor(@InjectRepository(Setting) private readonly settings: Repository<Setting>) {}

  async list(query: ListQueryDto) {
    const where = query.search
      ? [{ key: ILike(`%${query.search}%`) }, { label: ILike(`%${query.search}%`) }, { category: ILike(`%${query.search}%`) }]
      : {};
    const allowedSort = ['key', 'label', 'category', 'updatedAt'];
    const sortBy = allowedSort.includes(query.sortBy ?? '') ? query.sortBy! : 'updatedAt';
    const [items, total] = await this.settings.findAndCount({
      where,
      order: { [sortBy]: query.sortOrder === 'ASC' ? 'ASC' : 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit
    });
    return { items, total, page: query.page, limit: query.limit };
  }

  async create(dto: CreateSettingDto) {
    return this.settings.save(this.settings.create(dto));
  }

  async findOne(id: string) {
    const setting = await this.settings.findOne({ where: { id } });
    if (!setting) throw new NotFoundException('Configuracion no encontrada');
    return setting;
  }

  async update(id: string, dto: UpdateSettingDto) {
    const setting = await this.findOne(id);
    Object.assign(setting, dto);
    return this.settings.save(setting);
  }

  async remove(id: string) {
    const setting = await this.findOne(id);
    await this.settings.remove(setting);
    return { id, deleted: true };
  }
}
