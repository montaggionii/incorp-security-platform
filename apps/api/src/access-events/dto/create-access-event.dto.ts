import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { AccessResult } from '../../common/enums';

export class CreateAccessEventDto {
  @IsOptional()
  @IsString()
  employeeId?: string;

  @IsString()
  @MinLength(3)
  employeeName: string;

  @IsString()
  door: string;

  @IsString()
  building: string;

  @IsString()
  zone: string;

  @IsEnum(AccessResult)
  result: AccessResult;

  @IsString()
  ipAddress: string;

  @IsString()
  browser: string;

  @IsString()
  operatingSystem: string;

  @IsString()
  location: string;

  @IsString()
  status: string;
}
