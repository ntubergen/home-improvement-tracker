import React from 'react';
import {Image, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Project} from '../types';
import StatusBadge from './StatusBadge';

interface Props {
  project: Project;
  onPress: () => void;
}

export default function ProjectCard({project, onPress}: Props) {
  const thumb = project.images[0];

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      {thumb ? (
        <Image source={{uri: thumb}} style={styles.thumb} />
      ) : (
        <View style={styles.thumbPlaceholder}>
          <Text style={styles.thumbIcon}>🏠</Text>
        </View>
      )}
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{project.title}</Text>
        {project.category ? (
          <Text style={styles.category}>{project.category}</Text>
        ) : null}
        <StatusBadge status={project.status} />
        {project.description ? (
          <Text style={styles.desc} numberOfLines={2}>{project.description}</Text>
        ) : null}
        <Text style={styles.date}>
          Updated {new Date(project.updatedAt).toLocaleDateString()}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 6,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: {width: 0, height: 2},
  },
  thumb: {
    width: 90,
    height: 100,
  },
  thumbPlaceholder: {
    width: 90,
    height: 100,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbIcon: {fontSize: 28},
  info: {
    flex: 1,
    padding: 12,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  category: {
    fontSize: 12,
    color: '#64748b',
  },
  desc: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
  },
  date: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
  },
});
