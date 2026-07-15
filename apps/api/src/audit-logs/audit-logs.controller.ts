import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PermissionsGuard } from '../auth/permissions.guard';
import { RequirePermissions } from '../auth/permissions.decorator';
import { ListQueryDto } from '../common/query.dto';
import { AuditLogsService } from './audit-logs.service';
import { CreateAuditLogDto } from './dto/create-audit-log.dto';
import { UpdateAuditLogDto } from './dto/update-audit-log.dto';

@ApiBearerAuth()
@ApiTags('audit-logs')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
@Controller('audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogs: AuditLogsService) {}

  @RequirePermissions('logs:read')
  @Get()
  list(@Query() query: ListQueryDto) {
    return this.auditLogs.list(query);
  }

  @RequirePermissions('logs:read')
  @Get('recent')
  recent() {
    return this.auditLogs.recent();
  }

  @RequirePermissions('logs:write')
  @Post()
  create(@Body() dto: CreateAuditLogDto) {
    return this.auditLogs.create(dto);
  }

  @RequirePermissions('logs:write')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAuditLogDto) {
    return this.auditLogs.update(id, dto);
  }

  @RequirePermissions('logs:delete')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.auditLogs.remove(id);
  }
}
