import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable not set');
}

export const pool = new Pool({ connectionString });
export const adapter = new PrismaPg(pool);
