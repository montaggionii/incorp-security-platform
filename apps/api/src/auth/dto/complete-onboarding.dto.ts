import { IsBoolean, IsString, MinLength } from 'class-validator';

export class CompleteOnboardingDto {
  @IsString()
  @MinLength(3)
  recoveryQuestion: string;

  @IsString()
  @MinLength(3)
  recoveryAnswer: string;

  @IsBoolean()
  profileConfirmed: boolean;

  @IsBoolean()
  policiesAccepted: boolean;
}
