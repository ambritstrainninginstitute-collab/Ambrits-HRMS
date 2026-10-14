import React from 'react';
import { View, StyleSheet } from 'react-native';
import { THEME } from '../theme';

export default function Screen({ children, style }) {
  return <View style={[styles.root, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: THEME.colors.background },
});
