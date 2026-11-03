import React, {useEffect, useState} from 'react';
import {
  Alert,
  Image,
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
import {launchImageLibrary, launchCamera} from 'react-native-image-picker';
import {RootStackParamList} from '../navigation/AppNavigator';
import {getProjects, upsertProject, saveImage} from '../storage/dataService';
import {
  CATEGORIES,
  Project,
  ProjectStatus,
  STATUS_LABELS,
} from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, 'AddEditProject'>;

const STATUSES: {value: ProjectStatus; label: string}[] = Object.entries(
  STATUS_LABELS,
).map(([value, label]) => ({value: value as ProjectStatus, label}));

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export default function AddEditProjectScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const editId = route.params?.projectId;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('waiting_budget');
  const [category, setCategory] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [existingProject, setExistingProject] = useState<Project | undefined>();

  useEffect(() => {
    if (editId) {
      getProjects().then(projects => {
        const p = projects.find(x => x.id === editId);
        if (p) {
          setExistingProject(p);
          setTitle(p.title);
          setDescription(p.description);
          setStatus(p.status);
          setCategory(p.category);
          setImages(p.images);
        }
      });
    }
  }, [editId]);

  function pickImage() {
    Alert.alert('Add Image', 'Choose source', [
      {
        text: 'Camera',
        onPress: () =>
          launchCamera({mediaType: 'photo', quality: 0.8}, res => {
            const uri = res.assets?.[0]?.uri;
            if (uri) setImages(prev => [...prev, uri]);
          }),
      },
      {
        text: 'Gallery',
        onPress: () =>
          launchImageLibrary({mediaType: 'photo', selectionLimit: 10}, res => {
            const uris = res.assets
              ?.map(a => a.uri)
              .filter(Boolean) as string[];
            if (uris?.length) setImages(prev => [...prev, ...uris]);
          }),
      },
      {text: 'Cancel', style: 'cancel'},
    ]);
  }

  async function save() {
    if (!title.trim()) {
      Alert.alert('Required', 'Please enter a project title.');
      return;
    }
    setSaving(true);

    const projectId = editId ?? uuid();

    const resolvedImages: string[] = [];
    for (const uri of images) {
      try {
        resolvedImages.push(await saveImage(uri));
      } catch {
        resolvedImages.push(uri);
      }
    }

    const now = new Date().toISOString();
    const project: Project = {
      id: projectId,
      title: title.trim(),
      description: description.trim(),
      status,
      category,
      images: resolvedImages,
      notes: existingProject?.notes ?? [],
      createdAt: existingProject?.createdAt ?? now,
      updatedAt: now,
    };

    await upsertProject(project);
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
        {/* Title */}
        <Text style={styles.label}>Title *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Kitchen Backsplash"
          placeholderTextColor="#94a3b8"
          value={title}
          onChangeText={setTitle}
        />

        {/* Description */}
        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="What needs to be done?"
          placeholderTextColor="#94a3b8"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        {/* Status */}
        <Text style={styles.label}>Status</Text>
        <View style={styles.optionRow}>
          {STATUSES.map(s => (
            <TouchableOpacity
              key={s.value}
              style={[
                styles.optionChip,
                status === s.value && styles.optionChipActive,
              ]}
              onPress={() => setStatus(s.value)}>
              <Text
                style={[
                  styles.optionChipText,
                  status === s.value && styles.optionChipTextActive,
                ]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Category */}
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

        {/* Images */}
        <Text style={styles.label}>Images</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity style={styles.addImageBtn} onPress={pickImage}>
            <Text style={styles.addImageIcon}>📷</Text>
            <Text style={styles.addImageText}>Add</Text>
          </TouchableOpacity>
          {images.map((uri, i) => (
            <View key={i} style={styles.imageWrap}>
              <Image source={{uri}} style={styles.imageThumb} />
              <TouchableOpacity
                style={styles.removeImg}
                onPress={() =>
                  setImages(prev => prev.filter((_, j) => j !== i))
                }>
                <Text style={styles.removeImgText}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        {/* Save */}
        <TouchableOpacity
          style={[styles.saveBtn, saving && {opacity: 0.6}]}
          onPress={save}
          disabled={saving}>
          <Text style={styles.saveBtnText}>
            {saving
              ? 'Saving…'
              : editId
              ? 'Save Changes'
              : 'Create Project'}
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
  addImageBtn: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },
  addImageIcon: {fontSize: 22},
  addImageText: {fontSize: 11, color: '#64748b', marginTop: 2},
  imageWrap: {position: 'relative', marginRight: 8},
  imageThumb: {width: 80, height: 80, borderRadius: 10},
  removeImg: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeImgText: {color: '#fff', fontSize: 10, fontWeight: '700'},
  saveBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 28,
  },
  saveBtnText: {color: '#fff', fontSize: 16, fontWeight: '700'},
});
