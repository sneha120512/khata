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
}

async function fetchAll(table: 'customers' | 'entries') {
  const all: any[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await supabase
      .from(table).select('*').order('server_seq').range(from, from + 499);
    if (error) throw new Error(error.message);
    all.push(...data);
    if (data.length < 500) return all;
  }
}

async function pull(db: SQLiteDatabase) {
  for (const c of await fetchAll('customers')) {
    await db.runAsync(
      'INSERT OR IGNORE INTO customers (id, name, phone, created_at, synced) VALUES (?, ?, ?, ?, 1)',
      c.id, c.name, c.phone, new Date(c.created_at).toISOString()
    );
  }
  for (const e of await fetchAll('entries')) {
    await db.runAsync(
      `INSERT OR IGNORE INTO entries
       (id, customer_id, amount_paise, note, reverses_id, created_at, synced)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      e.id, e.customer_id, e.amount_paise, e.note, e.reverses_id,
      new Date(e.created_at).toISOString()
    );
  }
}

export async function sync(db: SQLiteDatabase) {
  await pushTable(db, 'customers');
  await pushTable(db, 'entries');
  await pull(db);
}