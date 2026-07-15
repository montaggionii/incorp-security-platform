import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PermissionsGuard } from '../auth/permissions.guard';
import { RequirePermissions } from '../auth/permissions.decorator';
import { ListQueryDto } from '../common/query.dto';
import { DevicesService } from './devices.service';
import { CreateDeviceDto } from './dto/create-device.dto';
import { UpdateDeviceDto } from './dto/update-device.dto';

@ApiBearerAuth()
@ApiTags('devices')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
@Controller('devices')
export class DevicesController {
  constructor(private readonly devices: DevicesService) {}

  @RequirePermissions('devices:read')
  @Get()
  list(@Query() query: ListQueryDto) {
    return this.devices.list(query);
  }

  @RequirePermissions('devices:read')
  @Get('metrics')
  metrics() {
    return this.devices.metrics();
  }

  @RequirePermissions('devices:write')
  @Post()
  create(@Body() dto: CreateDeviceDto) {
    return this.devices.create(dto);
  }

  @RequirePermissions('devices:write')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateDeviceDto) {
    return this.devices.update(id, dto);
  }

  @RequirePermissions('devices:delete')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.devices.remove(id);
  }
}
