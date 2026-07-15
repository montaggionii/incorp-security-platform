import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { EmployeeStatus } from '../common/enums';
import { ListQueryDto } from '../common/query.dto';
import { Employee } from './employee.entity';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class EmployeesService {
  constructor(@InjectRepository(Employee) private readonly employees: Repository<Employee>) {}

  async list(query: ListQueryDto) {
    const where: Record<string, unknown>[] = [];
    const base: Record<string, unknown> = {};
    if (query.department) base.department = query.department;
    if (query.status) base.status = query.status;
    if (query.search) {
      where.push({ ...base, name: ILike(`%${query.search}%`) });
      where.push({ ...base, email: ILike(`%${query.search}%`) });
      where.push({ ...base, employeeCode: ILike(`%${query.search}%`) });
      where.push({ ...base, position: ILike(`%${query.search}%`) });
    }
    const allowedSort = ['name', 'employeeCode', 'department', 'position', 'accessLevel', 'status', 'lastAccessAt', 'hiredAt'];
    const sortBy = allowedSort.includes(query.sortBy ?? '') ? query.sortBy! : 'name';

    const [items, total] = await this.employees.findAndCount({
      where: where.length ? where : base,
      order: { [sortBy]: query.sortOrder === 'ASC' ? 'ASC' : 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit
    });
    return { items, total, page: query.page, limit: query.limit };
  }

  async metrics() {
    const [total, active, connected, blocked, suspended, onLeave] = await Promise.all([
      this.employees.count(),
      this.employees.count({ where: { status: EmployeeStatus.Active } }),
      this.employees.count({ where: { status: EmployeeStatus.Connected } }),
      this.employees.count({ where: { status: EmployeeStatus.Blocked } }),
      this.employees.count({ where: { status: EmployeeStatus.Suspended } }),
      this.employees.count({ where: { status: EmployeeStatus.OnLeave } })
    ]);
    const byDepartment = await this.employees
      .createQueryBuilder('employee')
      .select('employee.department', 'department')
      .addSelect('COUNT(*)', 'total')
      .groupBy('employee.department')
      .orderBy('total', 'DESC')
      .getRawMany();
    const byStatus = await this.employees
      .createQueryBuilder('employee')
      .select('employee.status', 'status')
      .addSelect('COUNT(*)', 'total')
      .groupBy('employee.status')
      .orderBy('total', 'DESC')
      .getRawMany();
    return { total, active, connected, blocked, suspended, onLeave, disconnected: Math.max(total - connected, 0), byDepartment, byStatus };
  }

  async findOne(id: string) {
    const employee = await this.employees.findOne({ where: { id } });
    if (!employee) throw new NotFoundException('Empleado no encontrado');
    return employee;
  }

  async create(dto: CreateEmployeeDto) {
    return this.employees.save(
      this.employees.create({
        ...dto,
        photoUrl: dto.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(dto.name)}&background=09004F&color=fff`,
        registeredDevices: dto.lastDevice ? [dto.lastDevice] : [],
        sessions: [],
        lastAccessAt: new Date()
      })
    );
  }

  async update(id: string, dto: UpdateEmployeeDto) {
    const employee = await this.findOne(id);
    Object.assign(employee, dto);
    return this.employees.save(employee);
  }

  async block(id: string) {
    return this.update(id, { status: EmployeeStatus.Blocked });
  }

  async unblock(id: string) {
    return this.update(id, { status: EmployeeStatus.Active });
  }

  async remove(id: string) {
    const employee = await this.findOne(id);
    await this.employees.remove(employee);
    return { id, deleted: true };
  }
}
