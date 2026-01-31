import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const dbUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;

// Prefer DIRECT_URL for migrations (Supabase pooler/pgbouncer URLs often block DDL).
if (!dbUrl) {
  throw new Error("DIRECT_URL or DATABASE_URL must be set (see env.example)");
}

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: dbUrl,
  },
});
