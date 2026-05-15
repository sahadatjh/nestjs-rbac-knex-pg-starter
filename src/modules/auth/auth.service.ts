import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersRepository } from '../users/users.repository';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { hashPassword, comparePassword } from '../../utils/hash.util';
import { JwtPayload } from '../../common/decorators/user.decorator';
import { UserPublic } from '../users/user.entity';

export interface AuthTokenResponse {
  accessToken: string;
  user: UserPublic;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  // ─── Register ────────────────────────────────────────────────────────────────

  async register(dto: RegisterDto): Promise<AuthTokenResponse> {
    const existing = await this.usersRepository.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const hashed = await hashPassword(dto.password);
    const user = await this.usersRepository.create({
      name: dto.name,
      email: dto.email,
      phone: dto.phone,
      password: hashed,
    });

    this.logger.log(`New user registered: ${user.email}`);

    const accessToken = await this.signToken(user);
    return { accessToken, user: this.usersService.sanitize(user) };
  }

  // ─── Login ───────────────────────────────────────────────────────────────────

  async login(dto: LoginDto): Promise<AuthTokenResponse> {
    const user = await this.usersRepository.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status === 'banned') {
      throw new UnauthorizedException('Your account has been suspended');
    }

    if (user.status === 'inactive') {
      throw new UnauthorizedException('Your account is inactive');
    }

    const isMatch = await comparePassword(dto.password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    this.logger.log(`User logged in: ${user.email}`);

    const accessToken = await this.signToken(user);
    return { accessToken, user: this.usersService.sanitize(user) };
  }

  // ─── Logout ──────────────────────────────────────────────────────────────────

  /**
   * Stateless JWT logout — the client must discard the token.
   * Extend this with a token blacklist (Redis) for server-side invalidation.
   */
  async logout(userId: number): Promise<{ message: string }> {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    this.logger.log(`User logged out: ${user.email}`);
    return { message: 'Logged out successfully. Please discard your token.' };
  }

  // ─── Change Password ─────────────────────────────────────────────────────────

  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.usersRepository.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    const isMatch = await comparePassword(dto.currentPassword, user.password);
    if (!isMatch) {
      throw new BadRequestException('Current password is incorrect');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'New password must be different from current password',
      );
    }

    const hashed = await hashPassword(dto.newPassword);
    await this.usersRepository.updatePassword(user.id, hashed);

    this.logger.log(`Password changed for user: ${user.email}`);
    return { message: 'Password changed successfully' };
  }

  // ─── Forgot Password ─────────────────────────────────────────────────────────

  /**
   * Generates a short-lived (15m) password reset token.
   * In production: send this token to the user's email via a mail service.
   */
  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string; resetToken?: string }> {
    const user = await this.usersRepository.findByEmail(dto.email);

    // Always return success to avoid email enumeration attacks
    if (!user) {
      return {
        message: 'If your email is registered, you will receive a reset link shortly',
      };
    }

    const resetToken = await this.jwtService.signAsync(
      { sub: user.id, type: 'password-reset' },
      {
        secret: this.configService.getOrThrow<string>('JWT_SECRET'),
        expiresIn: '15m',
      },
    );

    this.logger.log(`Password reset token generated for: ${user.email}`);

    // TODO: Send resetToken via email (e.g., using a MailService)
    // Return token in response only for development purposes
    return {
      message: 'If your email is registered, you will receive a reset link shortly',
      resetToken, // Remove this in production — send via email instead
    };
  }

  // ─── Reset Password ──────────────────────────────────────────────────────────

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    let payload: JwtPayload & { type?: string };
    try {
      payload = await this.jwtService.verifyAsync(dto.token, {
        secret: this.configService.getOrThrow<string>('JWT_SECRET'),
      });
    } catch {
      throw new BadRequestException('Reset token is invalid or has expired');
    }

    if (payload.type !== 'password-reset') {
      throw new BadRequestException('Invalid reset token');
    }

    const user = await this.usersRepository.findById(payload.sub);
    if (!user) throw new NotFoundException('User not found');

    const isSame = await comparePassword(dto.password, user.password);
    if (isSame) {
      throw new BadRequestException(
        'New password must be different from your current password',
      );
    }

    const hashed = await hashPassword(dto.password);
    await this.usersRepository.updatePassword(user.id, hashed);

    this.logger.log(`Password reset for user: ${user.email}`);
    return { message: 'Password reset successfully. Please login with your new password.' };
  }

  // ─── Private Helpers ─────────────────────────────────────────────────────────

  private async signToken(user: { id: number; uuid: string; email: string; name: string; status: string }): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      uuid: user.uuid,
      email: user.email,
      name: user.name,
      status: user.status,
    };
    return this.jwtService.signAsync(payload);
  }
}
