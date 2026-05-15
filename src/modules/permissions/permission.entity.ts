export interface Permission {
  id: number;
  name: string;   // module.action format
  module: string;
  action: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}
