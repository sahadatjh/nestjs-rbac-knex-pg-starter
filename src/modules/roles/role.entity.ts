export interface Role {
  id: number;
  name: string;
  description: string | null;
  is_system: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface RoleWithPermissions extends Role {
  permissions: Permission[];
}

import { Permission } from '../permissions/permission.entity';
