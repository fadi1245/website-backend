
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@thijar.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'Enter a valid email address' })
  @MaxLength(254, { message: 'Email is too long' })
  email!: string;

  @ApiProperty({ example: 'your-password' })
  @IsString({ message: 'Enter your password' })
  @MinLength(1, { message: 'Enter your password' })
  @MaxLength(72, { message: 'Password is too long' })
  password!: string;
}

// Admin profile

export class AdminProfileDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ nullable: true, type: String })
  name!: string | null;
}

// Login and refresh response data

export class AuthSessionDataDto {
  @ApiProperty({
    description: 'When the current session token expires (ISO, UTC)',
    example: '2026-12-23T10:00:00.000Z',
  })
  expiresAt!: string;

  @ApiProperty({ type: AdminProfileDto })
  admin!: AdminProfileDto;
}

// Current admin profile response data

export class MeDataDto {
  @ApiProperty({ type: AdminProfileDto })
  admin!: AdminProfileDto;
}

// Standard login and refresh response

export class AuthSessionResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Admin logged in successfully' })
  message!: string;

  @ApiProperty({ type: AuthSessionDataDto })
  data!: AuthSessionDataDto;
}

// Standard current admin profile response

export class MeApiResponseDto {
  @ApiProperty({ example: 'success' })
  status!: string;

  @ApiProperty({ example: 'Admin profile fetched successfully' })
  message!: string;

  @ApiProperty({ type: MeDataDto })
  data!: MeDataDto;
}

// Internal profile structure returned by AuthService

export class MeResponseDto {
  @ApiProperty({ type: AdminProfileDto })
  admin!: AdminProfileDto;
}
