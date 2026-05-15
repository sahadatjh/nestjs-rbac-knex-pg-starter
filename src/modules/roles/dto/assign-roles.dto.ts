import { ApiProperty } from '@nestjs/swagger';
import { IsArray, ArrayNotEmpty, IsInt, Min } from 'class-validator';

export class AssignRolesDto {
  @ApiProperty({
    description: 'Array of role IDs to assign to the user',
    example: [1, 2],
    type: [Number],
  })
  @IsArray({ message: 'roleIds must be an array' })
  @ArrayNotEmpty({ message: 'roleIds must not be empty' })
  @IsInt({ each: true, message: 'Each role ID must be an integer' })
  @Min(1, { each: true })
  roleIds!: number[];
}
