import { ApiProperty } from '@nestjs/swagger';
import { IsArray, ArrayNotEmpty, IsInt, Min } from 'class-validator';

export class AssignPermissionsDto {
  @ApiProperty({
    description: 'Array of permission IDs to assign to the role',
    example: [1, 2, 3],
    type: [Number],
  })
  @IsArray({ message: 'permissionIds must be an array' })
  @ArrayNotEmpty({ message: 'permissionIds must not be empty' })
  @IsInt({ each: true, message: 'Each permission ID must be an integer' })
  @Min(1, { each: true })
  permissionIds!: number[];
}
