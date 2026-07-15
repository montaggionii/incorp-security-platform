import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PermissionsGuard } from '../auth/permissions.guard';
import { RequirePermissions } from '../auth/permissions.decorator';
import { ListQueryDto } from '../common/query.dto';
import { CreateSettingDto } from './dto/create-setting.dto';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { SettingsService } from './settings.service';

@ApiBearerAuth()
@ApiTags('settings')
@UseGuards(AuthGuard('jwt'), PermissionsGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @RequirePermissions('settings:read')
  @Get()
  list(@Query() query: ListQueryDto) {
    return this.settings.list(query);
  }

  @RequirePermissions('settings:write')
  @Post()
  create(@Body() dto: CreateSettingDto) {
    return this.settings.create(dto);
  }

  @RequirePermissions('settings:write')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSettingDto) {
    return this.settings.update(id, dto);
  }

  @RequirePermissions('settings:delete')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.settings.remove(id);
  }
}
