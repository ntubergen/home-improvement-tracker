import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {createHome} from '../storage/dataService';
import {useHome} from '../context/HomeContext';

export default function HomeSetupScreen() {
  const {refresh} = useHome();
  const [homeName, setHomeName] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleCreate() {
    if (!homeName.trim()) {
      Alert.alert('Required', 'Please enter a name for your home.');
      return;
    }
    setSaving(true);
    try {
      await createHome(homeName.trim(), 'local', '');
      await refresh();
    } catch (e: any) {
      Alert.alert('Error', e.message);
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.icon}>🏠</Text>
      <Text style={styles.title}>Welcome!</Text>
      <Text style={styles.subtitle}>
        Give your home a name to get started. You can change this later in Settings.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="e.g. The Johnson House"
        placeholderTextColor="#94a3b8"
        value={homeName}
        onChangeText={setHomeName}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={handleCreate}
      />

      <TouchableOpacity
        style={[styles.btn, saving && styles.btnDisabled]}
        onPress={handleCreate}
        disabled={saving}>
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>Get Started</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  icon: {fontSize: 72, marginBottom: 20},
  title: {fontSize: 28, fontWeight: '800', color: '#0f172a', textAlign: 'center', marginBottom: 12},
  subtitle: {
    fontSize: 15,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  input: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#0f172a',
    marginBottom: 16,
  },
  btn: {
    width: '100%',
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  btnDisabled: {opacity: 0.6},
  btnText: {fontSize: 16, color: '#fff', fontWeight: '700'},
});
