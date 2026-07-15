import { IsEnum, IsString, MinLength } from 'class-validator';
import { AlertPriority } from '../../common/enums';

export class CreateIncidentDto {
  @IsString()
  @MinLength(6)
  title: string;

  @IsEnum(AlertPriority)
  priority: AlertPriority;

  @IsString()
  assignedTo: string;

  @IsString()
  @MinLength(12)
  description: string;
}
