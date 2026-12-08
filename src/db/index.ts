import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzleMysql } from "drizzle-orm/mysql2";
import { Pool } from "pg";
import mysql2 from "mysql2/promise";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const useMysql =
  process.env.DB_CLIENT === "mysql" || databaseUrl.startsWith("mysql");

const globalForDb = globalThis as typeof globalThis & {
  __habeshaDb?: NodePgDatabase;
};

function createDb(): NodePgDatabase {
  if (useMysql) {
    // MySQL / MariaDB (XAMPP). Typed as the PG database shape so the whole
    // codebase shares one API; dialect-specific calls go through db-compat.
    const pool = mysql2.createPool({
      uri: databaseUrl,
      multipleStatements: true,
      connectionLimit: 10,
    });
    return drizzleMysql(pool) as unknown as NodePgDatabase;
  }
  return drizzlePg(new Pool({ connectionString: databaseUrl }));
}

export const db = globalForDb.__habeshaDb ?? createDb();
globalForDb.__habeshaDb = db;