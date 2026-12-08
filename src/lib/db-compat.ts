import { randomUUID } from "crypto";
import { eq, ilike, like, SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { isMysql } from "@/db/schema";

type IdTable = PgTable & { id: unknown };

/**
 * Insert a row and return it. PostgreSQL uses RETURNING; MySQL does not
 * support RETURNING, so we generate the id client-side and select it back.
 */
export async function insertRow<T extends IdTable>(
  table: T,
  values: T["$inferInsert"],
  tx?: unknown,
): Promise<T["$inferSelect"]> {
  const exec = (tx ?? db) as typeof db;
  if (isMysql) {
    const id = (values as { id?: string }).id ?? randomUUID();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (exec as any).insert(table).values({ ...(values as object), id });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await (exec as any)
      .select()
      .from(table)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .where(eq((table as any).id, id))
      .limit(1);
    return rows[0] as T["$inferSelect"];
  }
  const rows = (await exec
    .insert(table)
    .values(values)
    .returning()) as T["$inferSelect"][];
  return rows[0];
}

/** Update a row and return the fresh row (RETURNING on PG, select on MySQL). */
export async function updateRow<T extends IdTable>(
  table: T,
  where: SQL,
  set: Partial<T["$inferInsert"]>,
  tx?: unknown,
): Promise<T["$inferSelect"] | undefined> {
  const exec = (tx ?? db) as typeof db;
  if (isMysql) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (exec as any).update(table).set(set).where(where);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await (exec as any).select().from(table).where(where).limit(1);
    return rows[0] as T["$inferSelect"] | undefined;
  }
  const rows = (await exec
    .update(table)
    .set(set)
    .where(where)
    .returning()) as T["$inferSelect"][];
  return rows[0];
}

/** Case-insensitive search: ILIKE on PG, LIKE on MySQL (ci collations). */
export function likeOp(column: unknown, pattern: string): SQL {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return isMysql ? like(column as any, pattern) : ilike(column as any, pattern);
}

/** Run a raw SQL query and normalize rows across drivers. */
export async function rawRows(query: SQL): Promise<Record<string, unknown>[]> {
  const res = await db.execute(query);
  if (isMysql) {
    // mysql2 returns [rows, fields]
    return (res as unknown as [Record<string, unknown>[], unknown])[0];
  }
  return (res as { rows: Record<string, unknown>[] }).rows;
}