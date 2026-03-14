import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {ProjectStatus, STATUS_COLORS, STATUS_LABELS} from '../types';

export default function StatusBadge({status}: {status: ProjectStatus}) {
  return (
    <View style={[styles.badge, {backgroundColor: STATUS_COLORS[status] + '22'}]}>
      <View style={[styles.dot, {backgroundColor: STATUS_COLORS[status]}]} />
      <Text style={[styles.label, {color: STATUS_COLORS[status]}]}>
        {STATUS_LABELS[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
