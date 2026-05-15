export type UserStatus = 'active' | 'inactive' | 'banned';

export interface User {
  id: number;
  uuid: string;
  name: string;
  email: string;
  phone: string | null;
  password: string;
  status: UserStatus;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export type UserPublic = Omit<User, 'password' | 'deleted_at'>;
