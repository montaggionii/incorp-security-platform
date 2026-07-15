import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PermissionsGuard } from '../auth/permissions.guard';
import { RequirePermissions } from '../auth/permissions.decorator';
import { ReportsService } from './reports.service';

@ApiBearerAuth()
@ApiTags('reports')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @RequirePermissions('reports:generate')
  @Get('security-summary')
  summary(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reports.securitySummary(from, to);
  }
}
