import React, {useState} from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import RNFS from 'react-native-fs';
import {pick, types as DocTypes, isErrorWithCode, errorCodes} from '@react-native-documents/picker';
import {exportAllData, importAllData, getTasks, upsertTask, updateHomeName} from '../storage/dataService';
import {useHome} from '../context/HomeContext';
import {AppData} from '../types';
import {exportAllTasks, parseHmTaskFile} from '../utils/taskExport';

export default function SettingsScreen() {
  const {home, refresh} = useHome();

  const [newName, setNewName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function doRename() {
    if (!newName.trim()) return;
    setBusy(true);
    try {
      await updateHomeName(newName.trim());
      await refresh();
      setEditingName(false);
      setNewName('');
      setStatus('✅ Home name updated.');
    } catch (e: any) {
      setStatus(`❌ ${e.message}`);
    }
    setBusy(false);
  }

  async function doExportTasks() {
    setBusy(true);
    setStatus(null);
    try {
      const tasks = await getTasks();
      if (tasks.length === 0) {
        setStatus('No tasks to export.');
        setBusy(false);
        return;
      }
      const path = await exportAllTasks(tasks);
      const filename = path.split('/').pop();
      setStatus(`✅ Saved to Downloads/HomeTracker/${filename}`);
    } catch (e: any) {
      setStatus(`❌ Export failed: ${e.message}`);
    }
    setBusy(false);
  }

  async function doImportTasks() {
    try {
      const [res] = await pick({type: [DocTypes.allFiles]});
      const content = await RNFS.readFile(res.uri, 'utf8');
      const tasks = parseHmTaskFile(content);
      Alert.alert(
        'Import Tasks',
        `Import ${tasks.length} task(s)? Existing tasks with the same ID will be updated.`,
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'Import',
            onPress: async () => {
              setBusy(true);
              setStatus(null);
              try {
                for (const t of tasks) await upsertTask(t);
                setStatus(`✅ Imported ${tasks.length} task(s).`);
              } catch (e: any) {
                setStatus(`❌ Import failed: ${e.message}`);
              }
              setBusy(false);
            },
          },
        ],
      );
    } catch (e: any) {
      if (!isErrorWithCode(e) || e.code !== errorCodes.OPERATION_CANCELED) {
        setStatus(`❌ Import failed: ${e.message}`);
      }
    }
  }

  async function doExportData() {
    setBusy(true);
    setStatus(null);
    try {
      const data = await exportAllData();
      const json = JSON.stringify(data, null, 2);
      const filename = `home-tracker-backup-${Date.now()}.json`;
      const path = `${RNFS.DownloadDirectoryPath}/${filename}`;
      await RNFS.writeFile(path, json, 'utf8');
      setStatus(`✅ Backup saved to Downloads/${filename}`);
    } catch (e: any) {
      setStatus(`❌ Export failed: ${e.message}`);
    }
    setBusy(false);
  }

  async function doImportData() {
    try {
      const [res] = await pick({type: [DocTypes.allFiles]});
      const content = await RNFS.readFile(res.uri, 'utf8');
      const data: AppData = JSON.parse(content);
      Alert.alert(
        'Restore Backup',
        `Import ${data.projects.length} projects, ${data.blueprints.length} blueprints, ${data.tasks?.length ?? 0} tasks?\nExisting data is merged.`,
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'Restore',
            onPress: async () => {
              setBusy(true);
              setStatus(null);
              try {
                await importAllData(data);
                setStatus('✅ Backup restored.');
              } catch (e: any) {
                setStatus(`❌ Restore failed: ${e.message}`);
              }
              setBusy(false);
            },
          },
        ],
      );
    } catch (e: any) {
      if (!isErrorWithCode(e) || e.code !== errorCodes.OPERATION_CANCELED) {
        setStatus(`❌ Import failed: ${e.message}`);
      }
    }
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <View style={styles.content}>

        {/* ── Home name ─────────────────────────────── */}
        {home ? (
          <View style={styles.card}>
            <Text style={styles.cardIcon}>🏡</Text>
            <Text style={styles.cardTitle}>{home.name}</Text>
            {editingName ? (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="New home name"
                  placeholderTextColor="#94a3b8"
                  value={newName}
                  onChangeText={setNewName}
                  autoFocus
                />
                <View style={styles.row}>
                  <TouchableOpacity
                    style={[styles.btn, styles.btnBlue, {flex: 1}, busy && {opacity: 0.6}]}
                    onPress={doRename}
                    disabled={busy || !newName.trim()}>
                    <Text style={styles.btnTextWhite}>Save</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.btn, styles.btnOutline, {flex: 1}]}
                    onPress={() => {setEditingName(false); setNewName('');}}>
                    <Text style={styles.btnTextBlue}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <TouchableOpacity
                style={[styles.btn, styles.btnOutline]}
                onPress={() => setEditingName(true)}>
                <Text style={styles.btnTextBlue}>Rename Home</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}

        {/* ── Tasks ────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardIcon}>📋</Text>
          <Text style={styles.cardTitle}>Tasks</Text>
          <Text style={styles.cardDesc}>
            Export tasks as <Text style={styles.mono}>.hmtask</Text> files to share or transfer to another device. Import a <Text style={styles.mono}>.hmtask</Text> file to add tasks.
          </Text>
          <TouchableOpacity
            style={[styles.btn, styles.btnBlue, busy && {opacity: 0.6}]}
            onPress={doExportTasks}
            disabled={busy}>
            <Text style={styles.btnTextWhite}>Export All Tasks</Text>
          </TouchableOpacity>
          <View style={{height: 8}} />
          <TouchableOpacity
            style={[styles.btn, styles.btnOutline, busy && {opacity: 0.6}]}
            onPress={doImportTasks}
            disabled={busy}>
            <Text style={styles.btnTextBlue}>Import Tasks (.hmtask)</Text>
          </TouchableOpacity>
        </View>

        {/* ── Full Backup ───────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardIcon}>💾</Text>
          <Text style={styles.cardTitle}>Full Backup</Text>
          <Text style={styles.cardDesc}>
            Save everything — projects, blueprints, and tasks — to a JSON file. Use to back up or restore your data.
          </Text>
          <TouchableOpacity
            style={[styles.btn, styles.btnBlue, busy && {opacity: 0.6}]}
            onPress={doExportData}
            disabled={busy}>
            <Text style={styles.btnTextWhite}>Export Backup</Text>
          </TouchableOpacity>
          <View style={{height: 8}} />
          <TouchableOpacity
            style={[styles.btn, styles.btnOutline, busy && {opacity: 0.6}]}
            onPress={doImportData}
            disabled={busy}>
            <Text style={styles.btnTextBlue}>Restore from Backup</Text>
          </TouchableOpacity>
        </View>

        {/* ── Status ───────────────────────────────── */}
        {status ? (
          <View style={[styles.statusBox, status.startsWith('❌') && styles.statusBoxError]}>
            <Text style={[styles.statusText, status.startsWith('❌') && styles.statusTextError]}>
              {status}
            </Text>
          </View>
        ) : null}

        <View style={styles.about}>
          <Text style={styles.aboutTitle}>Home Improvement Tracker</Text>
          <Text style={styles.aboutVersion}>v2.0.0 · Local storage</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f8fafc'},
  header: {
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 16,
    backgroundColor: '#2563eb',
  },
  headerTitle: {fontSize: 22, fontWeight: '800', color: '#fff'},
  content: {padding: 16, gap: 16},
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: {width: 0, height: 2},
  },
  cardIcon: {fontSize: 36, marginBottom: 8},
  cardTitle: {fontSize: 18, fontWeight: '700', color: '#0f172a', marginBottom: 12},
  cardDesc: {fontSize: 13, color: '#64748b', lineHeight: 18, marginBottom: 16},
  mono: {fontFamily: 'monospace', color: '#0f172a'},
  row: {flexDirection: 'row', gap: 10},
  input: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 10,
  },
  btn: {width: '100%', paddingVertical: 13, borderRadius: 10, alignItems: 'center'},
  btnBlue: {backgroundColor: '#2563eb'},
  btnOutline: {backgroundColor: '#fff', borderWidth: 2, borderColor: '#2563eb'},
  btnTextWhite: {color: '#fff', fontWeight: '700', fontSize: 15},
  btnTextBlue: {color: '#2563eb', fontWeight: '700', fontSize: 15},
  statusBox: {
    backgroundColor: '#f0fdf4',
    borderRadius: 10,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#22c55e',
  },
  statusBoxError: {backgroundColor: '#fef2f2', borderLeftColor: '#ef4444'},
  statusText: {fontSize: 14, color: '#15803d'},
  statusTextError: {color: '#b91c1c'},
  about: {alignItems: 'center', paddingTop: 4, paddingBottom: 32},
  aboutTitle: {fontSize: 15, fontWeight: '700', color: '#334155'},
  aboutVersion: {fontSize: 12, color: '#94a3b8', marginTop: 4},
});
