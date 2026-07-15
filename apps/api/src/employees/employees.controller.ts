import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PermissionsGuard } from '../auth/permissions.guard';
import { RequirePermissions } from '../auth/permissions.decorator';
import { ListQueryDto } from '../common/query.dto';
import { EmployeesService } from './employees.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@ApiBearerAuth()
@ApiTags('employees')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}

  @RequirePermissions('users:read')
  @Get()
  list(@Query() query: ListQueryDto) {
    return this.employees.list(query);
  }

  @RequirePermissions('users:read')
  @Get('metrics')
  metrics() {
    return this.employees.metrics();
  }

  @RequirePermissions('users:read')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.employees.findOne(id);
  }

  @RequirePermissions('users:write')
  @Post()
  create(@Body() dto: CreateEmployeeDto) {
    return this.employees.create(dto);
  }

  @RequirePermissions('users:block')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateEmployeeDto) {
    return this.employees.update(id, dto);
  }

  @RequirePermissions('users:block')
  @Patch(':id/block')
  block(@Param('id') id: string) {
    return this.employees.block(id);
  }

  @RequirePermissions('users:block')
  @Patch(':id/unblock')
  unblock(@Param('id') id: string) {
    return this.employees.unblock(id);
  }

  @RequirePermissions('users:delete')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.employees.remove(id);
  }
}
