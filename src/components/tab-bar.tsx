import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, T, type IconName } from '@/components/ui';
import { MaxWidth, Radius, Space, TabBarHeight } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

// Icon pairs per route: [inactive, active].
const ICONS: Record<string, [IconName, IconName]> = {
  index: ['home-outline', 'home'],
  appointments: ['calendar-outline', 'calendar'],
  patients: ['people-outline', 'people'],
  money: ['wallet-outline', 'wallet'],
};

export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const c = useColors();
  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: c.card, borderTopColor: c.line, paddingBottom: Math.max(insets.bottom, Space.sm) },
      ]}>
      <View role="tablist" style={styles.inner}>
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const { options } = descriptors[route.key];
          const label = typeof options.title === 'string' ? options.title : route.name;
          const [off, on] = ICONS[route.name] ?? ['ellipse-outline', 'ellipse'];
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              role="tab"
              aria-selected={focused}
              accessibilityLabel={label}
              onPress={onPress}
              style={styles.item}>
              {({ pressed }) => (
                <>
                  <View
                    style={[
                      styles.iconWrap,
                      focused && { backgroundColor: c.accentSoft },
                      pressed && !focused && { backgroundColor: c.surface },
                    ]}>
                    <Icon name={focused ? on : off} size={22} color={focused ? c.accent : c.muted} />
                  </View>
                  <T type={focused ? 'smallStrong' : 'small'} color={focused ? c.accent : c.muted} style={styles.label}>
                    {label}
                  </T>
                </>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Space.sm },
  inner: { flexDirection: 'row', width: '100%', maxWidth: MaxWidth, alignSelf: 'center', minHeight: TabBarHeight - Space.sm },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  iconWrap: { width: 56, height: 30, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, lineHeight: 18 },
});
