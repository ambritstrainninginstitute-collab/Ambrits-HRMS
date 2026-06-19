import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { THEME } from '../theme';

const Bell = ({ color = '#fff', size = 18 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2Zm6-6V11a6 6 0 0 0-5-5.9V4a1 1 0 0 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1l-2-2Z"
      fill={color}
    />
  </Svg>
);

const Avatar = ({ text = 'A', size = 42 }) => (
  <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
    <Text style={styles.avatarTxt}>{text}</Text>
  </View>
);

function renderWithSlightBigInitials(text, initialStyle) {
  const s = String(text ?? '');
  if (!s) return null;
  const parts = s.split(/(\s+)/); // keep spaces
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^\s+$/.test(part)) return part;
    const first = part.slice(0, 1);
    const rest  = part.slice(1);
    return (
      <Text key={`${idx}:${part}`}>
        <Text style={initialStyle}>{first}</Text>
        {rest}
      </Text>
    );
  });
}

export default function AppHeader({
  titleTop = 'Ambrits',
  titleBottom = 'Attendance',
  badgeCount = 0,
  onPressBell,
  onPressProfile,
}) {
  const insets = useSafeAreaInsets();
  const showBadge = (badgeCount ?? 0) > 0;
  return (
    <View style={[styles.wrap, { paddingTop: Math.max(18, insets.top + 14) }]}>
      <View style={styles.row}>
        <View style={styles.left}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} />
          <View>
            <Text style={styles.titleLine} numberOfLines={1}>
              {renderWithSlightBigInitials(`${titleTop} ${titleBottom}`, styles.titleInitial)}
            </Text>
          </View>
        </View>
        <View style={styles.right}>
          <TouchableOpacity style={styles.iconBtn} onPress={onPressBell} activeOpacity={0.8}>
            <Bell color="#FFD54A" size={20} />
            {showBadge && (
              <View style={styles.badge}>
                <Text style={styles.badgeTxt}>{badgeCount > 99 ? '99+' : String(badgeCount)}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={onPressProfile} activeOpacity={0.8}>
            <Avatar text="A" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: THEME.colors.headerBg,
    paddingHorizontal: 14,
    paddingBottom: 22,
    minHeight: 92,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 48, height: 48, borderRadius: 12, resizeMode: 'contain' },
  titleLine: { color: '#fff', fontWeight: '800', fontSize: 16, lineHeight: 20 },
  titleInitial: { fontSize: 19, lineHeight: 20 },
  iconBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 16,
    alignItems: 'center',
  },
  badgeTxt: { color: '#fff', fontSize: 10, fontWeight: '800' },
  avatar: { backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { color: '#fff', fontWeight: '900', fontSize: 22 },
});
