import React, {useCallback, useState} from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import ProjectCard from '../components/ProjectCard';
import StatusBadge from '../components/StatusBadge';
import {getProjects} from '../storage/dataService';
import {Project, ProjectStatus, STATUS_LABELS} from '../types';
import {RootStackParamList} from '../navigation/AppNavigator';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const STATUSES: ProjectStatus[] = [
  'complete',
  'waiting_labor',
  'waiting_budget',
  'waiting_design',
  'waiting_parts',
];

export default function ProjectsScreen() {
  const navigation = useNavigation<Nav>();
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<ProjectStatus | null>(null);

  useFocusEffect(
    useCallback(() => {
      getProjects().then(setProjects);
    }, []),
  );

  const filtered = projects.filter(p => {
    const matchSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus ? p.status === filterStatus : true;
    return matchSearch && matchStatus;
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Projects</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('AddEditProject', {})}>
          <Text style={styles.addBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <TextInput
        style={styles.search}
        placeholder="Search projects..."
        placeholderTextColor="#94a3b8"
        value={search}
        onChangeText={setSearch}
      />

      {/* Status filter chips */}
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={STATUSES}
        keyExtractor={s => s}
        contentContainerStyle={styles.chips}
        renderItem={({item}) => (
          <TouchableOpacity
            onPress={() =>
              setFilterStatus(prev => (prev === item ? null : item))
            }
            style={[
              styles.chip,
              filterStatus === item && styles.chipActive,
            ]}>
            <Text
              style={[
                styles.chipText,
                filterStatus === item && styles.chipTextActive,
              ]}>
              {STATUS_LABELS[item]}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={p => p.id}
        renderItem={({item}) => (
          <ProjectCard
            project={item}
            onPress={() =>
              navigation.navigate('ProjectDetail', {projectId: item.id})
            }
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🏗️</Text>
            <Text style={styles.emptyText}>No projects yet.</Text>
            <Text style={styles.emptySubtext}>
              Tap "+ New" to add your first project.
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
  search: {
    margin: 16,
    marginBottom: 8,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chips: {paddingHorizontal: 16, paddingBottom: 8, gap: 8},
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chipActive: {backgroundColor: '#2563eb', borderColor: '#2563eb'},
  chipText: {fontSize: 12, color: '#64748b', fontWeight: '500'},
  chipTextActive: {color: '#fff'},
  list: {paddingBottom: 24},
  empty: {alignItems: 'center', paddingTop: 80},
  emptyIcon: {fontSize: 48, marginBottom: 12},
  emptyText: {fontSize: 16, fontWeight: '600', color: '#475569'},
  emptySubtext: {fontSize: 13, color: '#94a3b8', marginTop: 4},
});
