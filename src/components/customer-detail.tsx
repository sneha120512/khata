import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Button, FlatList, Text, TextInput, View } from 'react-native';
import { addEntry, listEntries } from '../db/ledger';

type Entry = { id: string; amount_paise: number; created_at: string };
type Props = { id: string; name: string; onBack: () => void };

export default function CustomerDetail({ id, name, onBack }: Props) {
  const db = useSQLiteContext();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [amount, setAmount] = useState('');
  const saving = useRef(false);

  const load = useCallback(async () => {
    setEntries(await listEntries(db, id));
  }, [db, id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  async function save(sign: 1 | -1) {
    const text = amount.trim();
    const paise = Math.round(Number(text) * 100);
    if (!/^\d+(\.\d{1,2})?$/.test(text) || paise === 0) {
      Alert.alert('Enter a valid amount, like 50 or 50.50');
      return;
    }
    if (saving.current) return; // stops double taps
    saving.current = true;
    try {
      await addEntry(db, id, sign * paise);
      setAmount('');
      await load();
    } finally {
      saving.current = false;
    }
  }

  const balance = entries.reduce((sum, e) => sum + e.amount_paise, 0);

  return (
    <View style={{ flex: 1, padding: 24, paddingTop: 64, backgroundColor: 'white', gap: 8 }}>
      <Button title="Back" onPress={onBack} />
      <Text style={{ fontSize: 22, color: 'black' }}>
        {name}: Rs {(balance / 100).toFixed(2)}
      </Text>
      <TextInput
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="Amount"
        placeholderTextColor="gray"
        style={{ borderWidth: 1, borderColor: 'gray', padding: 12, color: 'black' }}
      />
      <Button title="Gave credit" onPress={() => save(1)} />
      <Button title="Got payment" onPress={() => save(-1)} />
      <FlatList
        data={entries}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => (
          <Text style={{ paddingVertical: 8, color: 'black' }}>
            {new Date(item.created_at).toLocaleDateString()} {item.amount_paise > 0 ? 'Credit' : 'Payment'}: Rs{' '}
            {(Math.abs(item.amount_paise) / 100).toFixed(2)}
          </Text>
        )}
      />
    </View>
  );
}