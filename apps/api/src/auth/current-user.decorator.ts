import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export type AuthenticatedUser = {
  sub: string;
  name: string;
  email: string;
  role: string;
  department: string;
  company: string;
  country: string;
  accessLevel: string;
  mustChangePassword: boolean;
  onboardingComplete: boolean;
  permissions: string[];
};

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): AuthenticatedUser => {
  const request = context.switchToHttp().getRequest<{ user: AuthenticatedUser }>();
  return request.user;
});
