import { IsEnum, IsObject, IsOptional, IsString, MinLength } from 'class-validator';
import { AlertPriority } from '../../common/enums';

export class CreateAlertDto {
  @IsString()
  @MinLength(4)
  title: string;

  @IsString()
  category: string;

  @IsEnum(AlertPriority)
  priority: AlertPriority;

  @IsOptional()
  @IsString()
  status?: 'open' | 'reviewing' | 'closed';

  @IsString()
  source: string;

  @IsString()
  affectedUser: string;

  @IsString()
  @MinLength(8)
  description: string;

  @IsOptional()
  @IsObject()
  evidence?: Record<string, unknown>;
}
