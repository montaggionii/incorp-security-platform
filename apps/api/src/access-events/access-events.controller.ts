import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PermissionsGuard } from '../auth/permissions.guard';
import { RequirePermissions } from '../auth/permissions.decorator';
import { ListQueryDto } from '../common/query.dto';
import { AccessEventsService } from './access-events.service';
import { CreateAccessEventDto } from './dto/create-access-event.dto';
import { UpdateAccessEventDto } from './dto/update-access-event.dto';

@ApiBearerAuth()
@ApiTags('access-events')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
@Controller('access-events')
export class AccessEventsController {
  constructor(private readonly accessEvents: AccessEventsService) {}

  @RequirePermissions('access:read')
  @Get()
  list(@Query() query: ListQueryDto) {
    return this.accessEvents.list(query);
  }

  @RequirePermissions('access:read')
  @Get('metrics')
  metrics() {
    return this.accessEvents.metrics();
  }

  @RequirePermissions('access:write')
  @Post()
  create(@Body() dto: CreateAccessEventDto) {
    return this.accessEvents.create(dto);
  }

  @RequirePermissions('access:write')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAccessEventDto) {
    return this.accessEvents.update(id, dto);
  }

  @RequirePermissions('access:delete')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.accessEvents.remove(id);
  }
}
