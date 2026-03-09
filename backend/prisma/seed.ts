/**
 * Database Seed Script
 * Run with: pnpm prisma:seed
 *
 * Creates initial super admin user for platform management
 */

import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

// Load environment variables
config();

// Create database connection
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL environment variable not set');
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting database seed...\n');

  try {
    // Create Super Admin User
    const superAdminEmail = process.env.SUPER_ADMIN_EMAIL || 'admin@esign.local';
    const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD || 'AdminPassword123!';
    const superAdminFirstName = process.env.SUPER_ADMIN_FIRST_NAME || 'System';
    const superAdminLastName = process.env.SUPER_ADMIN_LAST_NAME || 'Administrator';

    console.log('📝 Creating super admin user...');
    console.log(`   Email: ${superAdminEmail}`);

    // Check if super admin already exists
    const existingAdmin = await prisma.user.findUnique({
      where: { email: superAdminEmail },
    });

    if (existingAdmin) {
      console.log('⚠️  Super admin user already exists!');
      console.log(`   User ID: ${existingAdmin.id}`);
      console.log(`   Email: ${existingAdmin.email}`);
      console.log(`   Is Super Admin: ${existingAdmin.isSuperAdmin}\n`);

      // Update if not already a super admin
      if (!existingAdmin.isSuperAdmin) {
        console.log('🔄 Updating user to be super admin...');
        await prisma.user.update({
          where: { id: existingAdmin.id },
          data: { isSuperAdmin: true },
        });
        console.log('✅ User updated to super admin!\n');
      }

      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(superAdminPassword, 10);

    // Create super admin user
    const superAdmin = await prisma.user.create({
      data: {
        email: superAdminEmail,
        password: hashedPassword,
        firstName: superAdminFirstName,
        lastName: superAdminLastName,
        isSuperAdmin: true,
        isActive: true,
        emailVerified: true, // Admin email pre-verified
      },
    });

    console.log('✅ Super admin user created!');
    console.log(`   User ID: ${superAdmin.id}`);
    console.log(`   Email: ${superAdmin.email}`);
    console.log(`   Name: ${superAdmin.firstName} ${superAdmin.lastName}`);
    console.log(`   Is Super Admin: ${superAdmin.isSuperAdmin}\n`);

    // Create default organization for testing
    console.log('📝 Creating default organization...');
    const defaultOrg = await prisma.organization.create({
      data: {
        name: 'E-Sign Platform',
        slug: 'esign-platform',
        description: 'Default platform organization for testing',
        isActive: true,
      },
    });

    console.log('✅ Default organization created!');
    console.log(`   Organization ID: ${defaultOrg.id}`);
    console.log(`   Name: ${defaultOrg.name}\n`);

    // Create membership for super admin in default org (optional, for testing)
    console.log('📝 Creating admin membership in default organization...');
    const membership = await prisma.membership.create({
      data: {
        userId: superAdmin.id,
        organizationId: defaultOrg.id,
        role: 'OWNER',
      },
    });

    console.log('✅ Admin membership created!');
    console.log(`   Membership ID: ${membership.id}`);
    console.log(`   Role: ${membership.role}\n`);

    // Summary
    console.log('═══════════════════════════════════════════════════');
    console.log('🎉 Database seed completed successfully!\n');
    console.log('Super Admin Credentials:');
    console.log(`   Email: ${superAdminEmail}`);
    console.log(`   Password: ${superAdminPassword} (change this in production!)`);
    console.log(`   User ID: ${superAdmin.id}\n`);
    console.log('Access the platform:');
    console.log('   Frontend: http://localhost:3000');
    console.log('   Backend: http://localhost:3001');
    console.log('   Super Admin Panel: http://localhost:3000/admin/super-admin\n');
    console.log('═══════════════════════════════════════════════════\n');
  } catch (error) {
    console.error('❌ Error seeding database:');
    if (error instanceof Error) {
      console.error(`   ${error.message}`);
    } else {
      console.error('   Unknown error occurred');
    }
    process.exit(1);
  }
}

// Run seed
main()
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
