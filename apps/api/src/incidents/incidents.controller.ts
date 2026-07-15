import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PermissionsGuard } from '../auth/permissions.guard';
import { RequirePermissions } from '../auth/permissions.decorator';
import { CurrentUser, AuthenticatedUser } from '../auth/current-user.decorator';
import { ListQueryDto } from '../common/query.dto';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { UpdateIncidentDto } from './dto/update-incident.dto';
import { IncidentsService } from './incidents.service';

@ApiBearerAuth()
@ApiTags('incidents')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidents: IncidentsService) {}

  @RequirePermissions('incidents:update')
  @Get()
  list(@Query() query: ListQueryDto) {
    return this.incidents.list(query);
  }

  @RequirePermissions('incidents:update')
  @Get('metrics')
  metrics() {
    return this.incidents.metrics();
  }

  @RequirePermissions('incidents:create')
  @Post()
  create(@Body() dto: CreateIncidentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.incidents.create(dto, user.name);
  }

  @RequirePermissions('incidents:update')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateIncidentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.incidents.update(id, dto, user.name);
  }

  @RequirePermissions('incidents:delete')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.incidents.remove(id);
  }
}
