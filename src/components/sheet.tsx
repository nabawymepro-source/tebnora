import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxWidth, Radius, Space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { T } from './ui';

/** Bottom sheet: dims the screen, slides a card up from the bottom, closes on scrim tap or back. */
export function Sheet({
  open, onClose, title, subtitle, children,
}: { open: boolean; onClose: () => void; title?: string; subtitle?: string; children: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {/* Modals render outside the root view, so RTL is set again here for web. */}
      <View style={[styles.root, { direction: 'rtl' }]}>
        <Pressable accessibilityLabel="قفل" style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]} onPress={onClose} />
        <Animated.View
          entering={SlideInDown.duration(240)}
          style={[styles.sheet, { backgroundColor: c.card, paddingBottom: insets.bottom + Space.lg }]}>
          <View style={[styles.grab, { backgroundColor: c.line }]} />
          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" bounces={false}>
            {title ? (
              <View style={{ gap: 2 }}>
                <T type="title">{title}</T>
                {subtitle ? <T type="small" color={c.muted}>{subtitle}</T> : null}
              </View>
            ) : null}
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    width: '100%', maxWidth: MaxWidth, alignSelf: 'center', maxHeight: '88%',
    borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, paddingTop: Space.sm,
  },
  grab: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: Space.sm },
  body: { paddingHorizontal: Space.lg, gap: Space.md },
});
