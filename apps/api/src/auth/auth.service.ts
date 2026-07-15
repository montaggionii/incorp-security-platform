import * as bcrypt from 'bcryptjs';
import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { JUNIOR_CYBERSECURITY_PERMISSIONS } from '../common/permissions';
import { AuthenticatedUser } from './current-user.decorator';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CompleteOnboardingDto } from './dto/complete-onboarding.dto';
import { LoginDto } from './dto/login.dto';

const developmentPasswordHash = '$2a$12$TQE/FFK19mVS/b0UpiIWLuaOkM6oxsoqnWtvE.OWlMzET0s8Kmj6i';

@Injectable()
export class AuthService {
  private adminUser = {
    id: 'anthony-montaggioni',
    name: 'Anthony Montaggioni',
    email: 'anthony.montaggioni@incorp.local',
    role: 'Tecnico Junior de Ciberseguridad',
    department: 'Centro de Operaciones de Seguridad (SOC)',
    company: 'INCORP - Empresa de Servicios de Seguridad',
    country: 'Republica Dominicana',
    accessLevel: 'Tecnico Junior',
    verified: true,
    status: 'active',
    hiredAt: '2026-01-01',
    lastAccessAt: null as string | null,
    mustChangePassword: true,
    onboardingComplete: false,
    recoveryConfigured: false,
    policiesAccepted: false,
    profilePhotoUrl: 'https://ui-avatars.com/api/?name=Anthony+Montaggioni&background=09004F&color=fff',
    productivity: {
      investigatedCases: 0,
      generatedReports: 0,
      reviewedAlerts: 0,
      averageInvestigationMinutes: 18,
      weekly: 86,
      monthly: 91
    },
    authorizedDevices: ['ThinkPad T14 SOC-01', 'iPhone corporativo SOC'],
    activeSessions: [] as string[],
    authHistory: [] as { date: string; result: string; ipAddress: string }[],
    permissions: [...JUNIOR_CYBERSECURITY_PERMISSIONS],
    passwordHash: developmentPasswordHash
  };

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService
  ) {
    this.adminUser.passwordHash = this.config.get<string>('ADMIN_PASSWORD_HASH', developmentPasswordHash);
  }

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const validEmail = normalizedEmail === this.adminUser.email;
    const validPassword = await bcrypt.compare(dto.password, this.adminUser.passwordHash);
    if (!validEmail || !validPassword) {
      throw new UnauthorizedException('Credenciales invalidas');
    }

    const now = new Date().toISOString();
    this.adminUser.lastAccessAt = now;
    this.adminUser.authHistory = [
      { date: now, result: 'success', ipAddress: 'simulated-corporate-session' },
      ...this.adminUser.authHistory
    ].slice(0, 20);
    const payload = this.buildPayload();

    return {
      accessToken: await this.jwt.signAsync(payload),
      refreshToken: await this.jwt.signAsync(payload, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET', 'development-refresh-secret'),
        expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d')
      }),
      user: {
        id: this.adminUser.id,
        name: this.adminUser.name,
        email: this.adminUser.email,
        role: this.adminUser.role,
        department: this.adminUser.department,
        company: this.adminUser.company,
        country: this.adminUser.country,
        accessLevel: this.adminUser.accessLevel,
        mustChangePassword: this.adminUser.mustChangePassword,
        onboardingComplete: this.adminUser.onboardingComplete,
        permissions: this.adminUser.permissions
      }
    };
  }

  async changePassword(dto: ChangePasswordDto, user: AuthenticatedUser) {
    this.ensureAnthony(user);
    const validPassword = await bcrypt.compare(dto.currentPassword, this.adminUser.passwordHash);
    if (!validPassword) {
      throw new UnauthorizedException('La contrasena actual no es valida');
    }
    if (await bcrypt.compare(dto.newPassword, this.adminUser.passwordHash)) {
      throw new BadRequestException('La nueva contrasena debe ser diferente a la temporal');
    }
    this.adminUser.passwordHash = await bcrypt.hash(dto.newPassword, 12);
    this.adminUser.mustChangePassword = false;
    return {
      message: 'Contrasena actualizada correctamente.',
      user: this.profile()
    };
  }

  completeOnboarding(dto: CompleteOnboardingDto, user: AuthenticatedUser) {
    this.ensureAnthony(user);
    if (this.adminUser.mustChangePassword) {
      throw new ForbiddenException('Debes cambiar la contrasena temporal antes de continuar.');
    }
    if (!dto.profileConfirmed || !dto.policiesAccepted) {
      throw new BadRequestException('Debes confirmar el perfil y aceptar las politicas internas.');
    }
    this.adminUser.recoveryConfigured = true;
    this.adminUser.policiesAccepted = true;
    this.adminUser.onboardingComplete = true;
    return {
      message: 'Onboarding completado correctamente.',
      user: this.profile()
    };
  }

  profile() {
    const { passwordHash: _passwordHash, ...user } = this.adminUser;
    return user;
  }

  private buildPayload(): AuthenticatedUser {
    return {
      sub: this.adminUser.id,
      name: this.adminUser.name,
      email: this.adminUser.email,
      role: this.adminUser.role,
      department: this.adminUser.department,
      company: this.adminUser.company,
      country: this.adminUser.country,
      accessLevel: this.adminUser.accessLevel,
      mustChangePassword: this.adminUser.mustChangePassword,
      onboardingComplete: this.adminUser.onboardingComplete,
      permissions: this.adminUser.permissions
    };
  }

  private ensureAnthony(user: AuthenticatedUser) {
    if (user.sub !== this.adminUser.id) {
      throw new ForbiddenException('Usuario no autorizado para esta operacion.');
    }
  }
}
