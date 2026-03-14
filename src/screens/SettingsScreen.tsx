import React, {useState} from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import RNFS from 'react-native-fs';
import DocumentPicker from 'react-native-document-picker';
import {exportAllData, getProjects, importAllData} from '../storage/store';
import {AppData} from '../types';

export default function SettingsScreen() {
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function doExport() {
    setBusy(true);
    setStatus(null);
    try {
      const data = await exportAllData();
      const json = JSON.stringify(data, null, 2);
      const filename = `home-tracker-export-${Date.now()}.json`;
      const path = `${RNFS.DownloadDirectoryPath}/${filename}`;
      await RNFS.writeFile(path, json, 'utf8');
      setStatus(`✅ Exported to Downloads/${filename}`);
    } catch (e: any) {
      setStatus(`❌ Export failed: ${e.message}`);
    }
    setBusy(false);
  }

  async function doImport() {
    try {
      const res = await DocumentPicker.pickSingle({
        type: [DocumentPicker.types.allFiles],
      });
      const content = await RNFS.readFile(res.uri, 'utf8');
      const data: AppData = JSON.parse(content);

      const projects = await getProjects();
      Alert.alert(
        'Import Data',
        `This will replace all existing data (${projects.length} projects). Continue?`,
        [
          {text: 'Cancel', style: 'cancel'},
          {
            text: 'Import',
            style: 'destructive',
            onPress: async () => {
              setBusy(true);
              setStatus(null);
              try {
                await importAllData(data);
                setStatus(
                  `✅ Imported ${data.projects.length} projects, ${data.blueprints.length} blueprints.`,
                );
              } catch (e: any) {
                setStatus(`❌ Import failed: ${e.message}`);
              }
              setBusy(false);
            },
          },
        ],
      );
    } catch (e: any) {
      if (!DocumentPicker.isCancel(e)) {
        setStatus(`❌ Import failed: ${e.message}`);
      }
    }
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Export / Import</Text>
      </View>

      <View style={styles.content}>
        {/* Export */}
        <View style={styles.card}>
          <Text style={styles.cardIcon}>📤</Text>
          <Text style={styles.cardTitle}>Export Data</Text>
          <Text style={styles.cardDesc}>
            Save all projects, notes, and blueprints to a JSON file in your
            Downloads folder.
          </Text>
          <TouchableOpacity
            style={[styles.btn, styles.btnBlue, busy && {opacity: 0.6}]}
            onPress={doExport}
            disabled={busy}>
            <Text style={styles.btnTextWhite}>
              {busy ? 'Exporting…' : 'Export to Downloads'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Import */}
        <View style={styles.card}>
          <Text style={styles.cardIcon}>📥</Text>
          <Text style={styles.cardTitle}>Import Data</Text>
          <Text style={styles.cardDesc}>
            Restore from a previously exported JSON file. This replaces all
            current data.
          </Text>
          <TouchableOpacity
            style={[styles.btn, styles.btnOutline, busy && {opacity: 0.6}]}
            onPress={doImport}
            disabled={busy}>
            <Text style={styles.btnTextBlue}>Choose File & Import</Text>
          </TouchableOpacity>
        </View>

        {/* Status message */}
        {status && (
          <View style={styles.statusBox}>
            <Text style={styles.statusText}>{status}</Text>
          </View>
        )}

        {/* About */}
        <View style={styles.about}>
          <Text style={styles.aboutTitle}>Home Improvement Tracker</Text>
          <Text style={styles.aboutVersion}>v1.0.0</Text>
          <Text style={styles.aboutDesc}>
            Track home improvement projects with photos, notes, status, and
            blueprint pin tagging.
          </Text>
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
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: {width: 0, height: 2},
  },
  cardIcon: {fontSize: 40, marginBottom: 8},
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  btn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnBlue: {backgroundColor: '#2563eb'},
  btnOutline: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#2563eb',
  },
  btnTextWhite: {color: '#fff', fontWeight: '700', fontSize: 15},
  btnTextBlue: {color: '#2563eb', fontWeight: '700', fontSize: 15},
  statusBox: {
    backgroundColor: '#f0fdf4',
    borderRadius: 10,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#22c55e',
  },
  statusText: {fontSize: 14, color: '#15803d'},
  about: {alignItems: 'center', paddingTop: 8, paddingBottom: 32},
  aboutTitle: {fontSize: 15, fontWeight: '700', color: '#334155'},
  aboutVersion: {fontSize: 12, color: '#94a3b8', marginBottom: 8},
  aboutDesc: {
    fontSize: 13,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
  },
});
