# Database Seed File Guide

## Overview

The seed file (`prisma/seed.ts`) initializes the database with a default super admin user and test organization. This is essential for getting started with the platform.

## Default Credentials

**Email:** `admin@esign.local`  
**Password:** `AdminPassword123!`

⚠️ **IMPORTANT:** Change these credentials in production!

## Running the Seed

### Prerequisites
- Database must be running
- Prisma migrations must be applied (`pnpm prisma migrate deploy`)

### Run Seed
```bash
cd backend
pnpm prisma:seed
```

### Expected Output
```
🌱 Starting database seed...

📝 Creating super admin user...
   Email: admin@esign.local
✅ Super admin user created!
   User ID: [uuid]
   Email: admin@esign.local
   Name: System Administrator
   Is Super Admin: true

📝 Creating default organization...
✅ Default organization created!
   Organization ID: [uuid]
   Name: E-Sign Platform

📝 Creating admin membership in default organization...
✅ Admin membership created!
   Membership ID: [uuid]
   Role: OWNER

═══════════════════════════════════════════════════
🎉 Database seed completed successfully!
═══════════════════════════════════════════════════
```

## Customization

Override default values using environment variables:

```bash
SUPER_ADMIN_EMAIL=myemail@company.com \
SUPER_ADMIN_PASSWORD=MySecurePassword123! \
SUPER_ADMIN_FIRST_NAME=John \
SUPER_ADMIN_LAST_NAME=Doe \
pnpm prisma:seed
```

## What the Seed Creates

### 1. Super Admin User
- **Email:** Configurable via `SUPER_ADMIN_EMAIL`
- **Password:** Bcrypt-hashed (10 rounds)
- **isSuperAdmin:** `true`
- **emailVerified:** `true` (pre-verified for testing)
- **isActive:** `true`

### 2. Default Organization
- **Name:** "E-Sign Platform"
- **Slug:** "esign-platform"
- **Purpose:** Test/demo organization for admin access

### 3. Admin Membership
- **Role:** `OWNER`
- **Organization:** Default organization
- **Purpose:** Links admin to the default org with full permissions

## Idempotency

The seed is **idempotent** - it's safe to run multiple times:

- If super admin already exists, it will be skipped
- If super admin doesn't have `isSuperAdmin: true`, it will be updated
- Organization and membership creation happens after admin verification

## Testing the Seeded Account

1. **Start backend:** `pnpm start`
2. **Start frontend:** `cd ../frontend-app && pnpm dev`
3. **Login to frontend:**
   - Go to http://localhost:3000/auth/sign-in
   - Email: `admin@esign.local`
   - Password: `AdminPassword123!`
4. **Access super admin panel:**
   - Navigate to http://localhost:3000/admin/super-admin
   - Should see dashboard with system statistics

## Production Considerations

### Security
- ❌ **DO NOT** use default credentials in production
- ✅ **DO** change password immediately after first login
- ✅ **DO** use strong, random passwords
- ✅ **DO** enable 2FA if implemented

### Database Reset
To completely reset and reseed:

```bash
# Drop and recreate database
pnpm prisma migrate reset

# This will:
# 1. Drop the database
# 2. Run all migrations
# 3. Run the seed file
```

⚠️ This deletes all data - only use in development!

### Environment Variables
Create a `.env.local` for development overrides:

```env
SUPER_ADMIN_EMAIL=dev@localhost
SUPER_ADMIN_PASSWORD=DevPassword123!
SUPER_ADMIN_FIRST_NAME=Dev
SUPER_ADMIN_LAST_NAME=Admin
DATABASE_URL=postgresql://user:password@localhost:5432/esign_dev
```

## Troubleshooting

### "PrismaClient is not defined"
The script uses `@prisma/client`. Ensure it's installed:
```bash
pnpm add -D @prisma/client
```

### "bcrypt not found"
Bcrypt is required for password hashing:
```bash
pnpm add -D bcrypt
pnpm add -D @types/bcrypt
```

### "User already exists" Error
This means the super admin was already created. The script handles this gracefully and will skip creation.

### Migrations Not Applied
Run migrations before seeding:
```bash
pnpm prisma migrate deploy
```

## Complete Setup Checklist

- [ ] Database running (PostgreSQL)
- [ ] `.env` configured with `DATABASE_URL`
- [ ] Migrations applied (`pnpm prisma migrate deploy`)
- [ ] Seed file executed (`pnpm prisma:seed`)
- [ ] Super admin user verified in database
- [ ] Frontend environment configured
- [ ] HTTPOnly cookie auth implemented in backend
- [ ] Sign-in test with seeded credentials
- [ ] Super admin panel access verified

## Next Steps

1. **Implement HTTPOnly cookies** in backend (see `HTTPONLY_COOKIE_AUTH_GUIDE.md`)
2. **Test authentication flow** with seeded super admin
3. **Create additional test users** via admin panel
4. **Configure organizations** for multi-tenant access
5. **Set up webhook management** for document signing

## References

- [Prisma Seed Documentation](https://www.prisma.io/docs/reference/api-reference/command-reference#db-seed)
- [User Model](../prisma/schema.prisma#L[user-model-line])
- [RBAC System](../src/lib/rbac.ts)
- [HTTPOnly Cookie Auth Guide](./HTTPONLY_COOKIE_AUTH_GUIDE.md)
