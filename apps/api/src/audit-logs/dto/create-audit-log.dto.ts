import { IsObject, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateAuditLogDto {
  @IsString()
  eventType: string;

  @IsString()
  @MinLength(3)
  actor: string;

  @IsOptional()
  @IsString()
  target?: string;

  @IsString()
  ipAddress: string;

  @IsString()
  device: string;

  @IsString()
  result: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
