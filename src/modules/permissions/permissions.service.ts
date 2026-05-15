import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PermissionsRepository } from './permissions.repository';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';

@Injectable()
export class PermissionsService {
  constructor(private readonly permissionsRepository: PermissionsRepository) {}

  async findAll() {
    return this.permissionsRepository.findAll();
  }

  async findById(id: number) {
    const perm = await this.permissionsRepository.findById(id);
    if (!perm) throw new NotFoundException(`Permission #${id} not found`);
    return perm;
  }

  async findByModule(module: string) {
    return this.permissionsRepository.findByModule(module);
  }

  async create(dto: CreatePermissionDto) {
    const existing = await this.permissionsRepository.findByName(dto.name);
    if (existing) {
      throw new ConflictException(`Permission "${dto.name}" already exists`);
    }

    // Parse module.action from the name
    const [module, action] = dto.name.split('.');
    return this.permissionsRepository.create({
      name: dto.name,
      module,
      action,
      description: dto.description,
    });
  }

  async update(id: number, dto: UpdatePermissionDto) {
    await this.findById(id);

    const updateData: any = { description: dto.description };

    if (dto.name) {
      const existing = await this.permissionsRepository.findByName(dto.name);
      if (existing && existing.id !== id) {
        throw new ConflictException(`Permission "${dto.name}" already exists`);
      }
      const [module, action] = dto.name.split('.');
      updateData.name = dto.name;
      updateData.module = module;
      updateData.action = action;
    }

    return this.permissionsRepository.update(id, updateData);
  }

  async remove(id: number) {
    const perm = await this.findById(id);
    await this.permissionsRepository.delete(id);
    return { message: `Permission "${perm.name}" deleted` };
  }
}
