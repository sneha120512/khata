import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Button, Text, TextInput, View } from 'react-native';
import { push } from '../db/sync';
import { supabase } from '../lib/supabase';

const box = { borderWidth: 1, borderColor: 'gray', padding: 10, color: 'black' };

export default function Account() {
  const db = useSQLiteContext();
  const [user, setUser] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user.email ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn() {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) Alert.alert(error.message);
    else setPassword('');
  }

  async function backUp() {
    setBusy(true);
    try {
      Alert.alert(`Backed up ${await push(db)} records`);
    } catch (e) {
      Alert.alert('Backup failed', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return (
      <View style={{ marginVertical: 12, gap: 8 }}>
        <Text style={{ color: 'black' }}>Signed in as {user}</Text>
        <Button title={busy ? 'Backing up...' : 'Back up now'} onPress={backUp} disabled={busy} />
        <Button title="Sign out" onPress={() => supabase.auth.signOut()} />
      </View>
    );
  }

  return (
    <View style={{ marginVertical: 12, gap: 8 }}>
      <TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor="gray"
        autoCapitalize="none" keyboardType="email-address" style={box} />
      <TextInput value={password} onChangeText={setPassword} placeholder="Password"
        placeholderTextColor="gray" secureTextEntry style={box} />
      <Button title="Sign in for backup" onPress={signIn} />
    </View>
  );
}