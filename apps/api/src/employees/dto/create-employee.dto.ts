import { IsArray, IsDateString, IsEmail, IsEnum, IsInt, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';
import { AccessLevel, EmployeeStatus } from '../../common/enums';

export class CreateEmployeeDto {
  @IsString()
  @MinLength(4)
  employeeCode: string;

  @IsString()
  @MinLength(3)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  photoUrl?: string;

  @IsString()
  position: string;

  @IsString()
  department: string;

  @IsInt()
  @Min(1)
  @Max(5)
  accessLevel: AccessLevel;

  @IsEnum(EmployeeStatus)
  status: EmployeeStatus;

  @IsString()
  shift: string;

  @IsString()
  supervisor: string;

  @IsDateString()
  hiredAt: string;

  @IsOptional()
  @IsString()
  lastIpAddress?: string;

  @IsOptional()
  @IsString()
  lastDevice?: string;

  @IsArray()
  @IsString({ each: true })
  permissions: string[];
}
