import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateSettingDto {
  @IsString()
  @MinLength(2)
  key: string;

  @IsString()
  label: string;

  @IsString()
  value: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsBoolean()
  sensitive?: boolean;
}
