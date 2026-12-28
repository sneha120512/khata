import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Text, TextInput, View } from 'react-native';
import { sync } from '../db/sync';
import { supabase } from '../lib/supabase';

const box = { borderWidth: 1, borderColor: 'gray', padding: 10, color: 'black' };

let current: Promise<void> | null = null;
function syncOnce(db: SQLiteDatabase) {
  current ??= sync(db).finally(() => { current = null; });
  return current;
}

type Props = { onSynced: () => void; version: number };

export default function Account({ onSynced, version }: Props) {
  const db = useSQLiteContext();
  const [user, setUser] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user.email ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const runSync = useCallback(async (showResult: boolean) => {
    setBusy(true);
    try {
      await syncOnce(db);
      onSynced();
      if (showResult) Alert.alert('Sync complete');
    } catch (e) {
      if (showResult) Alert.alert('Sync failed', (e as Error).message);
    } finally {
      const row = await db.getFirstAsync<{ n: number }>(
        `SELECT (SELECT COUNT(*) FROM customers WHERE synced = 0)
              + (SELECT COUNT(*) FROM entries WHERE synced = 0) AS n`
      );
      setPending(row?.n ?? 0);
      setBusy(false);
    }
  }, [db, onSynced]);

  useEffect(() => {
    if (user) runSync(false);
  }, [user, version, runSync]);

  async function signIn() {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) Alert.alert(error.message);
    else setPassword('');
  }

  if (user) {
    return (
      <View style={{ marginVertical: 12, gap: 8 }}>
        <Text style={{ color: 'black' }}>Signed in as {user}</Text>
        <Text style={{ color: 'gray' }}>
          {pending === 0 ? 'All records backed up' : `${pending} waiting to upload`}
        </Text>
        <Button title={busy ? 'Syncing...' : 'Sync now'} onPress={() => runSync(true)} disabled={busy} />
        <Button title="Sign out" onPress={() => supabase.auth.signOut()} />
      </View>
    );
  }

  return (
    <View style={{ marginVertical: 12, gap: 8 }}>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        placeholderTextColor="gray"
        autoCapitalize="none"
        keyboardType="email-address"
        style={box}
      />
      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        placeholderTextColor="gray"
        secureTextEntry
        style={box}
      />
      <Button title="Sign in for backup" onPress={signIn} />
    </View>
  );
}