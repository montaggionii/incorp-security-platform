import { IsObject, IsOptional, IsString } from 'class-validator';

export class UpdateAuditLogDto {
  @IsOptional()
  @IsString()
  eventType?: string;

  @IsOptional()
  @IsString()
  actor?: string;

  @IsOptional()
  @IsString()
  target?: string;

  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  device?: string;

  @IsOptional()
  @IsString()
  result?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
