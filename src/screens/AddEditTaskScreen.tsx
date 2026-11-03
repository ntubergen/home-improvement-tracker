import React, {useEffect, useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RootStackParamList} from '../navigation/AppNavigator';
import {getProjects, getTasks, upsertTask} from '../storage/dataService';
import {getLastViewedProject} from '../storage/lastViewed';
import {
  CATEGORIES,
  MaintenanceTask,
  Project,
  RECURRENCE_LABELS,
  RecurrenceType,
} from '../types';
import {computeNextDueDate} from '../utils/recurrence';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'AddEditTask'>;

const RECURRENCES: RecurrenceType[] = [
  'daily',
  'weekly',
  'monthly',
  'quarterly',
  'annually',
  'one_time',
];

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export default function AddEditTaskScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const editId = route.params?.taskId;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceType>('monthly');
  const [specificDate, setSpecificDate] = useState('');
  const [category, setCategory] = useState('');
  const [linkedProjectId, setLinkedProjectId] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [existingTask, setExistingTask] = useState<MaintenanceTask | undefined>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      const [allProjects, lastId] = await Promise.all([
        getProjects(),
        getLastViewedProject(),
      ]);
      setProjects(allProjects);

      if (editId) {
        const tasks = await getTasks();
        const t = tasks.find(x => x.id === editId);
        if (t) {
          setExistingTask(t);
          setTitle(t.title);
          setDescription(t.description);
          setRecurrence(t.recurrence);
          setSpecificDate(t.specificDate ?? '');
          setCategory(t.category);
          setLinkedProjectId(t.linkedProjectId);
          return;
        }
      }

      // New task: default to last viewed project, else first in list
      const defaultId =
        (lastId && allProjects.find(p => p.id === lastId)?.id) ??
        allProjects[0]?.id ??
        null;
      setLinkedProjectId(defaultId);
    }
    load();
  }, [editId]);

  async function save() {
    if (!title.trim()) {
      Alert.alert('Required', 'Please enter a task title.');
      return;
    }
    if (recurrence === 'one_time' && !specificDate.trim()) {
      Alert.alert('Required', 'Please enter a date for a one-time task (YYYY-MM-DD).');
      return;
    }
    setSaving(true);

    const now = new Date();
    const nextDueDate =
      recurrence === 'one_time'
        ? new Date(specificDate).toISOString()
        : (existingTask?.nextDueDate ?? computeNextDueDate(now, recurrence).toISOString());

    const task: MaintenanceTask = {
      id: editId ?? uuid(),
      title: title.trim(),
      description: description.trim(),
      recurrence,
      specificDate: recurrence === 'one_time' ? specificDate : undefined,
      nextDueDate,
      lastCompletedDate: existingTask?.lastCompletedDate ?? null,
      linkedProjectId,
      category,
      createdAt: existingTask?.createdAt ?? now.toISOString(),
      updatedAt: now.toISOString(),
    };

    await upsertTask(task);
    setSaving(false);
    navigation.goBack();
  }

  return (
    <KeyboardAvoidingView
      style={{flex: 1}}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}>
        <Text style={styles.label}>Title *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Change HVAC Filter"
          placeholderTextColor="#94a3b8"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Optional details..."
          placeholderTextColor="#94a3b8"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        <Text style={styles.label}>Frequency</Text>
        <View style={styles.optionRow}>
          {RECURRENCES.map(r => (
            <TouchableOpacity
              key={r}
              style={[
                styles.optionChip,
                recurrence === r && styles.optionChipActive,
              ]}
              onPress={() => setRecurrence(r)}>
              <Text
                style={[
                  styles.optionChipText,
                  recurrence === r && styles.optionChipTextActive,
                ]}>
                {RECURRENCE_LABELS[r]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {recurrence === 'one_time' ? (
          <>
            <Text style={styles.label}>Date * (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              placeholder="2025-12-01"
              placeholderTextColor="#94a3b8"
              value={specificDate}
              onChangeText={setSpecificDate}
              keyboardType="numbers-and-punctuation"
            />
          </>
        ) : null}

        <Text style={styles.label}>Category</Text>
        <View style={styles.optionRow}>
          {CATEGORIES.map(c => (
            <TouchableOpacity
              key={c}
              style={[
                styles.optionChip,
                category === c && styles.optionChipActive,
              ]}
              onPress={() => setCategory(prev => (prev === c ? '' : c))}>
              <Text
                style={[
                  styles.optionChipText,
                  category === c && styles.optionChipTextActive,
                ]}>
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Link to Project</Text>
        <View style={styles.optionRow}>
          {projects.map(p => (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.optionChip,
                linkedProjectId === p.id && styles.optionChipActive,
              ]}
              onPress={() =>
                setLinkedProjectId(prev => (prev === p.id ? null : p.id))
              }>
              <Text
                style={[
                  styles.optionChipText,
                  linkedProjectId === p.id && styles.optionChipTextActive,
                ]}>
                {p.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, saving && {opacity: 0.6}]}
          onPress={save}
          disabled={saving}>
          <Text style={styles.saveBtnText}>
            {saving ? 'Saving…' : editId ? 'Save Changes' : 'Create Task'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f8fafc'},
  content: {padding: 16, paddingBottom: 40},
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0f172a',
  },
  multiline: {height: 80, textAlignVertical: 'top'},
  optionRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  optionChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  optionChipActive: {backgroundColor: '#2563eb', borderColor: '#2563eb'},
  optionChipText: {fontSize: 13, color: '#475569'},
  optionChipTextActive: {color: '#fff', fontWeight: '600'},
  saveBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 28,
  },
  saveBtnText: {color: '#fff', fontSize: 16, fontWeight: '700'},
});
