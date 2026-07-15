import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { AlertPriority, IncidentStatus } from '../../common/enums';

export class UpdateIncidentDto {
  @IsOptional()
  @IsString()
  @MinLength(6)
  title?: string;

  @IsOptional()
  @IsEnum(IncidentStatus)
  status?: IncidentStatus;

  @IsOptional()
  @IsEnum(AlertPriority)
  priority?: AlertPriority;

  @IsOptional()
  @IsString()
  assignedTo?: string;

  @IsOptional()
  @IsString()
  @MinLength(12)
  description?: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  comment?: string;
}
