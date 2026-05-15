import knex from 'knex';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '..', '..', '..', '.env') });

const db = knex({
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'nestjs_template',
  },
});

// ─── Seed Data ─────────────────────────────────────────────────────────────

const PERMISSIONS = [
  // User permissions
  { name: 'user.create', module: 'user', action: 'create', description: 'Create users' },
  { name: 'user.read',   module: 'user', action: 'read',   description: 'Read users' },
  { name: 'user.update', module: 'user', action: 'update', description: 'Update users' },
  { name: 'user.delete', module: 'user', action: 'delete', description: 'Delete users' },
  // Role permissions
  { name: 'role.create', module: 'role', action: 'create', description: 'Create roles' },
  { name: 'role.read',   module: 'role', action: 'read',   description: 'Read roles' },
  { name: 'role.update', module: 'role', action: 'update', description: 'Update roles' },
  { name: 'role.delete', module: 'role', action: 'delete', description: 'Delete roles' },
  { name: 'role.assign', module: 'role', action: 'assign', description: 'Assign roles to users' },
  // Permission permissions
  { name: 'permission.create', module: 'permission', action: 'create', description: 'Create permissions' },
  { name: 'permission.read',   module: 'permission', action: 'read',   description: 'Read permissions' },
  { name: 'permission.update', module: 'permission', action: 'update', description: 'Update permissions' },
  { name: 'permission.delete', module: 'permission', action: 'delete', description: 'Delete permissions' },
];

const ROLES = [
  { name: 'super_admin', description: 'Full access to everything — bypasses all guards', is_system: true },
  { name: 'admin',       description: 'Administrative access', is_system: true },
  { name: 'user',        description: 'Standard user access', is_system: true },
];

// Permissions granted to the 'admin' role
const ADMIN_PERMISSIONS = [
  'user.create', 'user.read', 'user.update',
  'role.read', 'role.assign',
  'permission.read',
];

// Permissions granted to the 'user' role
const USER_PERMISSIONS = ['user.read'];

async function seed() {
  console.log('🌱 Starting RBAC seed...');

  try {
    // 1. Insert permissions (ignore duplicates)
    for (const perm of PERMISSIONS) {
      await db('permissions').insert(perm).onConflict('name').ignore();
    }
    console.log(`✅ Seeded ${PERMISSIONS.length} permissions`);

    // 2. Insert roles (ignore duplicates)
    for (const role of ROLES) {
      await db('roles').insert(role).onConflict('name').ignore();
    }
    console.log(`✅ Seeded ${ROLES.length} roles`);

    // 3. Assign permissions to 'admin' role
    const adminRole = await db('roles').where({ name: 'admin' }).first();
    const adminPerms = await db('permissions').whereIn('name', ADMIN_PERMISSIONS);
    for (const perm of adminPerms) {
      await db('role_permissions')
        .insert({ role_id: adminRole.id, permission_id: perm.id })
        .onConflict(['role_id', 'permission_id'])
        .ignore();
    }
    console.log(`✅ Assigned ${adminPerms.length} permissions to 'admin' role`);

    // 4. Assign permissions to 'user' role
    const userRole = await db('roles').where({ name: 'user' }).first();
    const userPerms = await db('permissions').whereIn('name', USER_PERMISSIONS);
    for (const perm of userPerms) {
      await db('role_permissions')
        .insert({ role_id: userRole.id, permission_id: perm.id })
        .onConflict(['role_id', 'permission_id'])
        .ignore();
    }
    console.log(`✅ Assigned ${userPerms.length} permissions to 'user' role`);

    // 5. Seed Users
    const bcrypt = require('bcrypt');
    const defaultPassword = await bcrypt.hash('secret123', 10);
    
    const USERS = [
      { name: 'Super Admin', email: 'superadmin@example.com', password: defaultPassword, status: 'active' },
      { name: 'Admin User',  email: 'admin@example.com',      password: defaultPassword, status: 'active' },
      { name: 'Normal User', email: 'user@example.com',       password: defaultPassword, status: 'active' },
    ];

    for (const user of USERS) {
      await db('users').insert(user).onConflict('email').ignore();
    }
    console.log(`✅ Seeded ${USERS.length} users (Password: secret123)`);

    // 6. Assign roles to users
    const superadminUser = await db('users').where({ email: 'superadmin@example.com' }).first();
    const superadminRole = await db('roles').where({ name: 'super_admin' }).first();
    if (superadminUser && superadminRole) {
      await db('user_roles').insert({ user_id: superadminUser.id, role_id: superadminRole.id }).onConflict(['user_id', 'role_id']).ignore();
    }

    const adminUser = await db('users').where({ email: 'admin@example.com' }).first();
    if (adminUser && adminRole) {
      await db('user_roles').insert({ user_id: adminUser.id, role_id: adminRole.id }).onConflict(['user_id', 'role_id']).ignore();
    }

    const normalUser = await db('users').where({ email: 'user@example.com' }).first();
    if (normalUser && userRole) {
      await db('user_roles').insert({ user_id: normalUser.id, role_id: userRole.id }).onConflict(['user_id', 'role_id']).ignore();
    }
    console.log(`✅ Assigned appropriate roles to the seeded users`);

    console.log('\n🎉 RBAC seed completed successfully!');
    console.log('\n📋 Summary:');
    console.log('  • super_admin — bypasses ALL guards automatically (no permissions needed)');
    console.log('  • admin       — user management + role/permission reads + role assignment');
    console.log('  • user        — read-only user access');
    console.log('\n👤 Test Accounts (Password: secret123):');
    console.log('  • superadmin@example.com (super_admin)');
    console.log('  • admin@example.com      (admin)');
    console.log('  • user@example.com       (user)');
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  } finally {
    await db.destroy();
  }
}

seed();
