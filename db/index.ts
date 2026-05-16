import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const hasDb = !!process.env.DATABASE_URL;
let dbInstance: any = null;

if (hasDb) {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  dbInstance = drizzle(pool, { schema });

  // Initialize tables if they don't exist
  pool.query(`
    CREATE TABLE IF NOT EXISTS "datasets" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "filename" text NOT NULL,
      "row_count" integer NOT NULL DEFAULT 0,
      "status" text NOT NULL DEFAULT 'processing',
      "upload_time" timestamp NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS "raw_data" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "dataset_id" uuid NOT NULL REFERENCES "datasets"("id") ON DELETE CASCADE,
      "data" jsonb NOT NULL
    );
    CREATE TABLE IF NOT EXISTS "cleansed_data" (
      "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "dataset_id" uuid NOT NULL REFERENCES "datasets"("id") ON DELETE CASCADE,
      "data" jsonb NOT NULL
    );
  `).catch(console.error);
}

export const db = dbInstance;

export const executeQuery = async (sql: string, params: any[] = []) => {
  if (!hasDb) throw new Error("Mock DB does not support raw SQL execution.");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const res = await pool.query(sql, params);
    return res;
  } finally {
    await pool.end();
  }
};

// Mock store for fallback
export const mockDb = {
  datasets: [] as any[],
  rawData: [] as any[],
};
