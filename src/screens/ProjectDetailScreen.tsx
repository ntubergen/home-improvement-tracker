import React, {useCallback, useState} from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useFocusEffect, useNavigation, useRoute, RouteProp} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RootStackParamList} from '../navigation/AppNavigator';
import {deleteProject, getProjects, upsertProject} from '../storage/dataService';
import {setLastViewedProject} from '../storage/lastViewed';
import {Project, ProjectNote} from '../types';
import StatusBadge from '../components/StatusBadge';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'ProjectDetail'>;

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export default function ProjectDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const {projectId} = route.params;

  const [project, setProject] = useState<Project | null>(null);
  const [noteText, setNoteText] = useState('');
  const [lightboxUri, setLightboxUri] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      getProjects().then(projects => {
        const p = projects.find(x => x.id === projectId);
        setProject(p ?? null);
        if (p) {
          navigation.setOptions({title: p.title});
          setLastViewedProject(p.id);
        }
      });
    }, [projectId]),
  );

  async function addNote() {
    if (!noteText.trim() || !project) return;
    const note: ProjectNote = {
      id: uuid(),
      text: noteText.trim(),
      createdAt: new Date().toISOString(),
    };
    const updated = {...project, notes: [note, ...project.notes], updatedAt: new Date().toISOString()};
    await upsertProject(updated);
    setProject(updated);
    setNoteText('');
  }

  async function deleteNote(noteId: string) {
    if (!project) return;
    const updated = {
      ...project,
      notes: project.notes.filter(n => n.id !== noteId),
      updatedAt: new Date().toISOString(),
    };
    await upsertProject(updated);
    setProject(updated);
  }

  function confirmDelete() {
    Alert.alert('Delete Project', 'This cannot be undone.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteProject(projectId);
          navigation.goBack();
        },
      },
    ]);
  }

  if (!project) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => navigation.navigate('AddEditProject', {projectId})}>
          <Text style={styles.editBtnText}>✏️ Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete}>
          <Text style={styles.deleteBtnText}>🗑 Delete</Text>
        </TouchableOpacity>
      </View>

      {/* Status & Category */}
      <View style={styles.row}>
        <StatusBadge status={project.status} />
        {project.category ? (
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{project.category}</Text>
          </View>
        ) : null}
      </View>

      {/* Description */}
      {project.description ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.bodyText}>{project.description}</Text>
        </View>
      ) : null}

      {/* Images */}
      {project.images.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Images ({project.images.length})</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {project.images.map((uri, i) => (
              <TouchableOpacity key={i} onPress={() => setLightboxUri(uri)}>
                <Image source={{uri}} style={styles.imageThumb} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Notes */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notes</Text>
        <View style={styles.noteInputRow}>
          <TextInput
            style={styles.noteInput}
            placeholder="Add a note…"
            placeholderTextColor="#94a3b8"
            value={noteText}
            onChangeText={setNoteText}
            multiline
          />
          <TouchableOpacity style={styles.noteAddBtn} onPress={addNote}>
            <Text style={styles.noteAddBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
        {project.notes.length === 0 && (
          <Text style={styles.emptyNotes}>No notes yet.</Text>
        )}
        {project.notes.map(note => (
          <View key={note.id} style={styles.noteCard}>
            <Text style={styles.noteDate}>
              {new Date(note.createdAt).toLocaleString()}
            </Text>
            <Text style={styles.noteText}>{note.text}</Text>
            <TouchableOpacity
              style={styles.noteDelete}
              onPress={() => deleteNote(note.id)}>
              <Text style={styles.noteDeleteText}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* Dates */}
      <Text style={styles.meta}>
        Created {new Date(project.createdAt).toLocaleDateString()}
        {'  ·  '}
        Updated {new Date(project.updatedAt).toLocaleDateString()}
      </Text>

      {/* Lightbox */}
      <Modal visible={!!lightboxUri} transparent animationType="fade">
        <TouchableOpacity
          style={styles.lightbox}
          onPress={() => setLightboxUri(null)}>
          {lightboxUri && (
            <Image
              source={{uri: lightboxUri}}
              style={styles.lightboxImage}
              resizeMode="contain"
            />
          )}
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: '#f8fafc'},
  content: {padding: 16, paddingBottom: 40},
  actions: {flexDirection: 'row', gap: 10, marginBottom: 16},
  editBtn: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  editBtnText: {color: '#fff', fontWeight: '700'},
  deleteBtn: {
    flex: 1,
    backgroundColor: '#fee2e2',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  deleteBtnText: {color: '#ef4444', fontWeight: '700'},
  row: {flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap'},
  categoryBadge: {
    backgroundColor: '#f1f5f9',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  categoryText: {fontSize: 12, color: '#475569', fontWeight: '600'},
  section: {marginBottom: 20},
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  bodyText: {fontSize: 15, color: '#334155', lineHeight: 22},
  imageThumb: {
    width: 120,
    height: 120,
    borderRadius: 10,
    marginRight: 8,
  },
  noteInputRow: {flexDirection: 'row', gap: 8, marginBottom: 10},
  noteInput: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#0f172a',
  },
  noteAddBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  noteAddBtnText: {color: '#fff', fontWeight: '700'},
  emptyNotes: {fontSize: 13, color: '#94a3b8'},
  noteCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#2563eb',
  },
  noteDate: {fontSize: 11, color: '#94a3b8', marginBottom: 4},
  noteText: {fontSize: 14, color: '#334155'},
  noteDelete: {position: 'absolute', top: 8, right: 8, padding: 4},
  noteDeleteText: {color: '#94a3b8', fontSize: 12},
  meta: {fontSize: 12, color: '#94a3b8', textAlign: 'center', marginTop: 8},
  lightbox: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lightboxImage: {width: '100%', height: '80%'},
});
