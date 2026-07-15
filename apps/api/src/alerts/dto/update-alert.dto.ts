import { IsEnum, IsObject, IsOptional, IsString, MinLength } from 'class-validator';
import { AlertPriority } from '../../common/enums';

export class UpdateAlertDto {
  @IsOptional()
  @IsString()
  @MinLength(4)
  title?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsEnum(AlertPriority)
  priority?: AlertPriority;

  @IsOptional()
  @IsString()
  status?: 'open' | 'reviewing' | 'closed';

  @IsOptional()
  @IsString()
  source?: string;

  @IsOptional()
  @IsString()
  affectedUser?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsObject()
  evidence?: Record<string, unknown>;
}
