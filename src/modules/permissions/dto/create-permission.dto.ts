import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  Matches,
} from 'class-validator';

export class CreatePermissionDto {
  @ApiProperty({
    example: 'user.create',
    description: 'Permission name in module.action format',
  })
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(100)
  @Matches(/^[a-z_]+\.[a-z_]+$/, {
    message: 'Permission name must follow the format: module.action (e.g. user.create)',
  })
  name!: string;

  @ApiProperty({ example: 'Can create users', required: false })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}
