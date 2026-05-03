import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import 'dotenv/config';



// 1. Create a native Node.js Postgres connection pool
const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL 
});

// 2. Wrap the pool in the Prisma Postgres Adapter
const adapter = new PrismaPg(pool);

// 3. Inject the adapter into the Prisma Client
export const prisma = new PrismaClient();
