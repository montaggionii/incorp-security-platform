import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateDeviceDto {
  @IsString()
  @MinLength(3)
  assetTag: string;

  @IsString()
  name: string;

  @IsString()
  type: string;

  @IsString()
  owner: string;

  @IsString()
  operatingSystem: string;

  @IsString()
  ipAddress: string;

  @IsString()
  location: string;

  @IsOptional()
  @IsString()
  status?: 'healthy' | 'warning' | 'quarantined' | 'offline';
}
