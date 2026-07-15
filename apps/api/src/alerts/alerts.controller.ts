import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PermissionsGuard } from '../auth/permissions.guard';
import { RequirePermissions } from '../auth/permissions.decorator';
import { ListQueryDto } from '../common/query.dto';
import { AlertsService } from './alerts.service';
import { CreateAlertDto } from './dto/create-alert.dto';
import { UpdateAlertDto } from './dto/update-alert.dto';

@ApiBearerAuth()
@ApiTags('alerts')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @RequirePermissions('alerts:read')
  @Get()
  list(@Query() query: ListQueryDto) {
    return this.alerts.list(query);
  }

  @RequirePermissions('alerts:read')
  @Get('metrics')
  metrics() {
    return this.alerts.metrics();
  }

  @RequirePermissions('alerts:write')
  @Post()
  create(@Body() dto: CreateAlertDto) {
    return this.alerts.create(dto);
  }

  @RequirePermissions('alerts:write')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAlertDto) {
    return this.alerts.update(id, dto);
  }

  @RequirePermissions('alerts:delete')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.alerts.remove(id);
  }
}
