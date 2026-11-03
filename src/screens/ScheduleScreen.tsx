import React, {useCallback, useState} from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {completeTask, deleteTask, getTasks} from '../storage/dataService';
import {DueStatus, MaintenanceTask, RECURRENCE_LABELS} from '../types';
import {formatDueDate, getDueStatus} from '../utils/recurrence';
import {exportSingleTask} from '../utils/taskExport';
import {RootStackParamList} from '../navigation/AppNavigator';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const STATUS_COLOR: Record<DueStatus, string> = {
  overdue: '#ef4444',
  due_today: '#f59e0b',
  due_soon: '#3b82f6',
  upcoming: '#22c55e',
  completed: '#94a3b8',
};

const STATUS_LABEL: Record<DueStatus, string> = {
  overdue: 'Overdue',
  due_today: 'Due Today',
  due_soon: 'Due Soon',
  upcoming: 'Upcoming',
  completed: 'Completed',
};

type Filter = 'all' | DueStatus;

const FILTERS: {value: Filter; label: string}[] = [
  {value: 'all', label: 'All'},
  {value: 'overdue', label: 'Overdue'},
  {value: 'due_today', label: 'Due Today'},
  {value: 'due_soon', label: 'Due Soon'},
  {value: 'upcoming', label: 'Upcoming'},
  {value: 'completed', label: 'Done'},
];

type TaskWithStatus = MaintenanceTask & {dueStatus: DueStatus};

export default function ScheduleScreen() {
  const navigation = useNavigation<Nav>();
  const [tasks, setTasks] = useState<TaskWithStatus[]>([]);
  const [filter, setFilter] = useState<Filter>('all');

  useFocusEffect(
    useCallback(() => {
      getTasks().then(raw =>
        setTasks(
          raw.map(t => ({
            ...t,
            dueStatus: getDueStatus(t.nextDueDate, t.lastCompletedDate, t.recurrence),
          })),
        ),
      );
    }, []),
  );

  const filtered =
    filter === 'all' ? tasks : tasks.filter(t => t.dueStatus === filter);

  function handleLongPress(task: TaskWithStatus) {
    Alert.alert(task.title, undefined, [
      {
        text: 'Edit',
        onPress: () => navigation.navigate('AddEditTask', {taskId: task.id}),
      },
      {
        text: 'Export (.hmtask)',
        onPress: async () => {
          try {
            const path = await exportSingleTask(task);
            const filename = path.split('/').pop();
            Alert.alert('Exported', `Saved to Downloads/HomeTracker/${filename}`);
          } catch (e: any) {
            Alert.alert('Error', e.message);
          }
        },
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Delete Task', 'This cannot be undone.', [
            {text: 'Cancel', style: 'cancel'},
            {
              text: 'Delete',
              style: 'destructive',
              onPress: async () => {
                await deleteTask(task.id);
                setTasks(prev => prev.filter(t => t.id !== task.id));
              },
            },
          ]),
      },
      {text: 'Cancel', style: 'cancel'},
    ]);
  }

  function handleTap(task: TaskWithStatus) {
    if (task.dueStatus === 'completed') {
      handleLongPress(task);
      return;
    }
    Alert.alert(`Mark Complete?`, `"${task.title}"`, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Done ✓',
        onPress: async () => {
          const updated = await completeTask(task);
          const newStatus = getDueStatus(
            updated.nextDueDate,
            updated.lastCompletedDate,
            updated.recurrence,
          );
          setTasks(prev =>
            prev
              .map(t =>
                t.id === updated.id ? {...updated, dueStatus: newStatus} : t,
              )
              .sort(
                (a, b) =>
                  new Date(a.nextDueDate).getTime() -
                  new Date(b.nextDueDate).getTime(),
              ),
          );
        },
      },
    ]);
  }

  function renderTask({item}: {item: TaskWithStatus}) {
    const color = STATUS_COLOR[item.dueStatus];
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => handleTap(item)}
        onLongPress={() => handleLongPress(item)}
        activeOpacity={0.75}>
        <View style={[styles.colorBar, {backgroundColor: color}]} />
        <View style={styles.cardBody}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={[styles.badge, {backgroundColor: color + '22'}]}>
              <Text style={[styles.badgeText, {color}]}>
                {STATUS_LABEL[item.dueStatus]}
              </Text>
            </View>
          </View>
          {item.description ? (
            <Text style={styles.cardDesc} numberOfLines={1}>
              {item.description}
            </Text>
          ) : null}
          <View style={styles.cardFooter}>
            <View style={styles.chip}>
              <Text style={styles.chipText}>
                {RECURRENCE_LABELS[item.recurrence]}
              </Text>
            </View>
            {item.category ? (
              <View style={styles.chip}>
                <Text style={styles.chipText}>{item.category}</Text>
              </View>
            ) : null}
            <Text style={styles.dueText}>
              Due {formatDueDate(item.nextDueDate)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Schedule</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AddEditTask', {})}>
          <Text style={styles.addBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={FILTERS}
        keyExtractor={f => f.value}
        contentContainerStyle={styles.filterRow}
        renderItem={({item}) => (
          <TouchableOpacity
            style={[
              styles.filterChip,
              filter === item.value && styles.filterChipActive,
            ]}
            onPress={() => setFilter(item.value)}>
            <Text
              style={[
                styles.filterChipText,
                filter === item.value && styles.filterChipTextActive,
              ]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      <FlatList
        data={filtered}
        keyExtractor={t => t.id}
        renderItem={renderTask}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyText}>No maintenance tasks.</Text>
            <Text style={styles.emptySubtext}>
              Tap "+ New" to add a reminder.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f8fafc'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 12,
    backgroundColor: '#2563eb',
  },
  headerTitle: {fontSize: 22, fontWeight: '800', color: '#fff'},
  addBtn: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 7,
  },
  addBtnText: {color: '#2563eb', fontWeight: '700', fontSize: 14},
  filterRow: {paddingHorizontal: 16, paddingVertical: 10, gap: 8},
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterChipActive: {backgroundColor: '#2563eb', borderColor: '#2563eb'},
  filterChipText: {fontSize: 12, color: '#64748b', fontWeight: '500'},
  filterChipTextActive: {color: '#fff'},
  list: {padding: 16, gap: 10, paddingBottom: 32},
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: {width: 0, height: 2},
  },
  colorBar: {width: 5},
  cardBody: {flex: 1, padding: 14},
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    flex: 1,
    marginRight: 8,
  },
  badge: {borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3},
  badgeText: {fontSize: 11, fontWeight: '700'},
  cardDesc: {fontSize: 13, color: '#64748b', marginBottom: 8},
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  chip: {
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  chipText: {fontSize: 11, color: '#475569'},
  dueText: {fontSize: 11, color: '#94a3b8', marginLeft: 'auto'},
  empty: {alignItems: 'center', paddingTop: 80},
  emptyIcon: {fontSize: 48, marginBottom: 12},
  emptyText: {fontSize: 16, fontWeight: '600', color: '#475569'},
  emptySubtext: {fontSize: 13, color: '#94a3b8', marginTop: 4},
});
