import React, {useCallback, useRef, useState} from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {launchImageLibrary} from 'react-native-image-picker';
import {
  deleteBlueprint,
  deleteBlueprintPin,
  getBlueprints,
  getProjects,
  upsertBlueprint,
  upsertBlueprintPin,
  saveImage,
} from '../storage/dataService';
import {Blueprint, BlueprintPin, Project} from '../types';

const SCREEN_W = Dimensions.get('window').width;

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// Placeholder blueprint (simple floor plan SVG rendered as a view)
function PlaceholderBlueprint() {
  return (
    <View style={styles.placeholder}>
      <Text style={styles.placeholderText}>📐 No blueprint loaded</Text>
      <Text style={styles.placeholderSub}>
        Tap "Add Blueprint" to upload a floor plan image
      </Text>
    </View>
  );
}

export default function BlueprintScreen() {
  const [blueprints, setBlueprints] = useState<Blueprint[]>([]);
  const [selectedBp, setSelectedBp] = useState<Blueprint | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [imageSize, setImageSize] = useState({w: SCREEN_W, h: 300});

  // Pin placement state
  const [pendingPin, setPendingPin] = useState<{x: number; y: number} | null>(null);
  const [pinLabel, setPinLabel] = useState('');
  const [pinProjectId, setPinProjectId] = useState<string | null>(null);
  const [selectedPin, setSelectedPin] = useState<BlueprintPin | null>(null);

  useFocusEffect(
    useCallback(() => {
      Promise.all([getBlueprints(), getProjects()]).then(([bps, projs]) => {
        setBlueprints(bps);
        setProjects(projs);
        if (bps.length && !selectedBp) setSelectedBp(bps[0]);
        else if (selectedBp) {
          const refreshed = bps.find(b => b.id === selectedBp.id);
          setSelectedBp(refreshed ?? null);
        }
      });
    }, []),
  );

  async function addBlueprint() {
    launchImageLibrary({mediaType: 'photo'}, async res => {
      const localUri = res.assets?.[0]?.uri;
      if (!localUri) return;
      const id = uuid();
      let uri = localUri;
      try {
        uri = await saveImage(localUri);
      } catch {
        // fall back to original uri
      }
      const name = `Blueprint ${blueprints.length + 1}`;
      const bp: Blueprint = {
        id,
        name,
        uri,
        pins: [],
        createdAt: new Date().toISOString(),
      };
      await upsertBlueprint(bp);
      const updated = await getBlueprints();
      setBlueprints(updated);
      setSelectedBp(bp);
    });
  }

  function handleBlueprintTap(evt: any) {
    if (!selectedBp) return;
    const {locationX, locationY} = evt.nativeEvent;
    const x = locationX / imageSize.w;
    const y = locationY / imageSize.h;
    setPendingPin({x, y});
    setPinLabel('');
    setPinProjectId(null);
  }

  async function confirmAddPin() {
    if (!selectedBp || !pendingPin || !pinLabel.trim()) return;
    const pin: BlueprintPin = {
      id: uuid(),
      label: pinLabel.trim(),
      projectId: pinProjectId,
      x: pendingPin.x,
      y: pendingPin.y,
    };
    await upsertBlueprintPin(selectedBp.id, pin);
    const updated = await getBlueprints();
    setBlueprints(updated);
    setSelectedBp(updated.find(b => b.id === selectedBp.id) ?? null);
    setPendingPin(null);
    setPinLabel('');
  }

  async function confirmDeletePin(pin: BlueprintPin) {
    if (!selectedBp) return;
    Alert.alert('Remove Pin', `Remove "${pin.label}"?`, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await deleteBlueprintPin(selectedBp.id, pin.id);
          const updated = await getBlueprints();
          setBlueprints(updated);
          setSelectedBp(updated.find(b => b.id === selectedBp.id) ?? null);
          setSelectedPin(null);
        },
      },
    ]);
  }

  async function confirmDeleteBlueprint() {
    if (!selectedBp) return;
    Alert.alert('Delete Blueprint', 'This will remove the blueprint and all its pins.', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteBlueprint(selectedBp.id);
          const updated = await getBlueprints();
          setBlueprints(updated);
          setSelectedBp(updated[0] ?? null);
        },
      },
    ]);
  }

  const linkedProject = (pin: BlueprintPin) =>
    pin.projectId ? projects.find(p => p.id === pin.projectId) : null;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Blueprint</Text>
        <TouchableOpacity style={styles.addBtn} onPress={addBlueprint}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      {/* Blueprint selector tabs */}
      {blueprints.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs}>
          {blueprints.map(bp => (
            <TouchableOpacity
              key={bp.id}
              style={[styles.tab, selectedBp?.id === bp.id && styles.tabActive]}
              onPress={() => setSelectedBp(bp)}>
              <Text
                style={[
                  styles.tabText,
                  selectedBp?.id === bp.id && styles.tabTextActive,
                ]}>
                {bp.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <ScrollView>
        {/* Blueprint image with pins */}
        {selectedBp ? (
          <View>
            <TouchableOpacity
              activeOpacity={0.95}
              onPress={handleBlueprintTap}>
              <Image
                source={{uri: selectedBp.uri}}
                style={styles.blueprintImage}
                resizeMode="contain"
                onLayout={e => {
                  setImageSize({
                    w: e.nativeEvent.layout.width,
                    h: e.nativeEvent.layout.height,
                  });
                }}
              />
              {/* Render pins */}
              {selectedBp.pins.map(pin => (
                <TouchableOpacity
                  key={pin.id}
                  style={[
                    styles.pin,
                    {
                      left: pin.x * imageSize.w - 14,
                      top: pin.y * imageSize.h - 14,
                    },
                  ]}
                  onPress={e => {
                    e.stopPropagation();
                    setSelectedPin(pin);
                  }}>
                  <Text style={styles.pinIcon}>📍</Text>
                </TouchableOpacity>
              ))}
            </TouchableOpacity>
            <Text style={styles.hint}>Tap the blueprint to place a pin</Text>
            <TouchableOpacity
              style={styles.deleteBpBtn}
              onPress={confirmDeleteBlueprint}>
              <Text style={styles.deleteBpText}>🗑 Remove this blueprint</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <PlaceholderBlueprint />
        )}

        {/* Pin list */}
        {selectedBp && selectedBp.pins.length > 0 && (
          <View style={styles.pinList}>
            <Text style={styles.pinListTitle}>Pinned Locations</Text>
            {selectedBp.pins.map(pin => {
              const proj = linkedProject(pin);
              return (
                <TouchableOpacity
                  key={pin.id}
                  style={styles.pinRow}
                  onPress={() => setSelectedPin(pin)}>
                  <Text style={styles.pinRowIcon}>📍</Text>
                  <View style={styles.pinRowInfo}>
                    <Text style={styles.pinRowLabel}>{pin.label}</Text>
                    {proj && (
                      <Text style={styles.pinRowProject}>→ {proj.title}</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Add Pin Modal */}
      <Modal visible={!!pendingPin} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>New Pin</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Pin label (e.g. Master Bath)"
              placeholderTextColor="#94a3b8"
              value={pinLabel}
              onChangeText={setPinLabel}
            />
            <Text style={styles.modalLabel}>Link to project (optional)</Text>
            <ScrollView style={{maxHeight: 160}}>
              <TouchableOpacity
                style={[
                  styles.projectOption,
                  !pinProjectId && styles.projectOptionActive,
                ]}
                onPress={() => setPinProjectId(null)}>
                <Text style={!pinProjectId ? styles.projectOptionTextActive : styles.projectOptionText}>
                  None
                </Text>
              </TouchableOpacity>
              {projects.map(p => (
                <TouchableOpacity
                  key={p.id}
                  style={[
                    styles.projectOption,
                    pinProjectId === p.id && styles.projectOptionActive,
                  ]}
                  onPress={() => setPinProjectId(p.id)}>
                  <Text
                    style={
                      pinProjectId === p.id
                        ? styles.projectOptionTextActive
                        : styles.projectOptionText
                    }>
                    {p.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setPendingPin(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirm}
                onPress={confirmAddPin}>
                <Text style={styles.modalConfirmText}>Add Pin</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Pin Detail Modal */}
      <Modal visible={!!selectedPin} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setSelectedPin(null)}>
          <View style={styles.modalBox}>
            {selectedPin && (
              <>
                <Text style={styles.modalTitle}>📍 {selectedPin.label}</Text>
                {linkedProject(selectedPin) && (
                  <Text style={styles.pinDetailProject}>
                    Linked: {linkedProject(selectedPin)?.title}
                  </Text>
                )}
                <TouchableOpacity
                  style={styles.deletePinBtn}
                  onPress={() => {
                    setSelectedPin(null);
                    confirmDeletePin(selectedPin);
                  }}>
                  <Text style={styles.deletePinText}>Remove Pin</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalCancel}
                  onPress={() => setSelectedPin(null)}>
                  <Text style={styles.modalCancelText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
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
  tabs: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    maxHeight: 44,
  },
  tab: {paddingHorizontal: 16, paddingVertical: 10},
  tabActive: {borderBottomWidth: 2, borderBottomColor: '#2563eb'},
  tabText: {fontSize: 14, color: '#64748b'},
  tabTextActive: {color: '#2563eb', fontWeight: '700'},
  blueprintImage: {
    width: SCREEN_W,
    height: 320,
    backgroundColor: '#e2e8f0',
  },
  pin: {position: 'absolute', width: 28, height: 28, alignItems: 'center', justifyContent: 'center'},
  pinIcon: {fontSize: 24},
  hint: {
    textAlign: 'center',
    fontSize: 12,
    color: '#94a3b8',
    paddingVertical: 8,
  },
  deleteBpBtn: {alignSelf: 'center', paddingVertical: 8},
  deleteBpText: {color: '#ef4444', fontSize: 13},
  pinList: {padding: 16},
  pinListTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 6,
    gap: 10,
  },
  pinRowIcon: {fontSize: 18},
  pinRowInfo: {flex: 1},
  pinRowLabel: {fontSize: 14, fontWeight: '600', color: '#0f172a'},
  pinRowProject: {fontSize: 12, color: '#2563eb', marginTop: 2},
  placeholder: {
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
    margin: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },
  placeholderText: {fontSize: 16, fontWeight: '600', color: '#475569'},
  placeholderSub: {fontSize: 13, color: '#94a3b8', marginTop: 6, textAlign: 'center'},
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 36,
  },
  modalTitle: {fontSize: 18, fontWeight: '700', color: '#0f172a', marginBottom: 14},
  modalLabel: {fontSize: 13, color: '#64748b', marginBottom: 8, marginTop: 12},
  modalInput: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: '#0f172a',
  },
  projectOption: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 4,
    backgroundColor: '#f8fafc',
  },
  projectOptionActive: {backgroundColor: '#dbeafe'},
  projectOptionText: {fontSize: 14, color: '#475569'},
  projectOptionTextActive: {fontSize: 14, color: '#2563eb', fontWeight: '600'},
  modalBtns: {flexDirection: 'row', gap: 10, marginTop: 16},
  modalCancel: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelText: {color: '#475569', fontWeight: '600'},
  modalConfirm: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalConfirmText: {color: '#fff', fontWeight: '700'},
  pinDetailProject: {fontSize: 14, color: '#2563eb', marginBottom: 16},
  deletePinBtn: {
    backgroundColor: '#fee2e2',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  deletePinText: {color: '#ef4444', fontWeight: '700'},
});
