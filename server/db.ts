import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL || process.env.DIRECT_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL (or DIRECT_URL) must be set. Did you forget to configure your database?",
  );
}

// Supabase requires SSL. Some Windows/corporate environments surface this as
// "self-signed certificate in certificate chain" unless we disable CA verification.
// You can override this behavior by setting PGSSL_REJECT_UNAUTHORIZED=true/false.
const shouldUseSsl =
  /[?&]sslmode=require\b/i.test(connectionString) ||
  /supabase\.(co|com)\b/i.test(connectionString);

const rejectUnauthorized =
  (process.env.PGSSL_REJECT_UNAUTHORIZED ?? "false").toLowerCase() === "true";

export const pool = new Pool({
  connectionString,
  ...(shouldUseSsl
    ? {
        ssl: {
          rejectUnauthorized,
        },
      }
    : {}),
});
export const db = drizzle(pool, { schema });
