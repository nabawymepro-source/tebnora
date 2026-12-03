import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxWidth, Space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { T } from './ui';

/** Solid brand band at the top of each tab screen; runs under the status bar. */
export function TopBar({ title, subtitle, start, end }: { title?: string; subtitle?: string; start?: ReactNode; end?: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: c.brand, paddingTop: insets.top }}>
      <View style={styles.inner}>
        {start}
        <View style={{ flex: 1, minWidth: 0 }}>
          {title ? <T type="title" color={c.onBrand} numberOfLines={1}>{title}</T> : null}
          {subtitle ? <T type="small" color={c.brandMuted} numberOfLines={1}>{subtitle}</T> : null}
        </View>
        {end}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inner: {
    flexDirection: 'row', alignItems: 'center', gap: Space.md, width: '100%', maxWidth: MaxWidth, alignSelf: 'center',
    paddingHorizontal: Space.lg, paddingTop: Space.sm, paddingBottom: Space.md, minHeight: 60,
  },
});
