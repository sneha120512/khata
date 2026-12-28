import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Button, FlatList, Text, TextInput, View } from 'react-native';
import Account from '../components/account';
import CustomerDetail from '../components/customer-detail';
import { addCustomer, listCustomers } from '../db/ledger';

type Customer = { id: string; name: string; balance: number };

export default function Home() {
  const db = useSQLiteContext();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<Customer | null>(null);

  const load = useCallback(async () => {
    setCustomers(await listCustomers(db));
  }, [db]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function save() {
    if (!name.trim()) return;
    await addCustomer(db, name);
    setName('');
    await load();
  }

  if (selected) {
    return (
      <CustomerDetail
        id={selected.id}
        name={selected.name}
        onBack={() => { setSelected(null); load(); }}
      />
    );
  }

  return (
    <View style={{ flex: 1, padding: 24, paddingTop: 64, backgroundColor: 'white' }}>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Customer name"
        placeholderTextColor="gray"
        style={{ borderWidth: 1, borderColor: 'gray', padding: 12, marginBottom: 8, color: 'black' }}
      />
      <Button title="Add customer" onPress={save} />
      <Account onSynced={load} version={customers.length} />
      <FlatList
        data={customers}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => (
          <Text
            onPress={() => setSelected(item)}
            style={{ fontSize: 18, paddingVertical: 12, color: 'black' }}>
            {item.name}: Rs {(item.balance / 100).toFixed(2)}
          </Text>
        )}
        ListEmptyComponent={<Text style={{ marginTop: 16, color: 'gray' }}>No customers yet</Text>}
      />
    </View>
  );
}