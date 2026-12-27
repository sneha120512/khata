import type { SQLiteDatabase } from 'expo-sqlite';
import { supabase } from '../lib/supabase';

async function pushTable(db: SQLiteDatabase, table: 'customers' | 'entries') {
  const rows = await db.getAllAsync<any>(
    `SELECT * FROM ${table} WHERE synced = 0 ORDER BY created_at`
  );
  for (const { synced, ...row } of rows) {
    const { error } = await supabase
      .from(table)
      .upsert(row, { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
    await db.runAsync(`UPDATE ${table} SET synced = 1 WHERE id = ?`, row.id);
  }
  return rows.length;
}

export async function push(db: SQLiteDatabase) {
  const customers = await pushTable(db, 'customers'); // customers must go first
  const entries = await pushTable(db, 'entries');
  return customers + entries;
}