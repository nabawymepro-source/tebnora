import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { Radius, Space, Type } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

type TType = keyof typeof Type;

export function T({
  type = 'body', color, style, children, numberOfLines,
}: { type?: TType; color?: string; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number }) {
  const c = useColors();
  return (
    <Text numberOfLines={numberOfLines} style={[Type[type], { color: color ?? c.ink, writingDirection: 'rtl' }, style]}>
      {children}
    </Text>
  );
}

export type IconName = ComponentProps<typeof Ionicons>['name'];
export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: string }) {
  const c = useColors();
  return <Ionicons name={name} size={size} color={color ?? c.ink} />;
}

export function Card({ children, style, padded = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean }) {
  const c = useColors();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.card, borderColor: c.line, shadowColor: c.shadow },
        padded && { padding: Space.lg },
        style,
      ]}>
      {children}
    </View>
  );
}

export function Pill({ label, fg, bg }: { label: string; fg: string; bg: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <T type="tiny" color={fg}>{label}</T>
    </View>
  );
}

export function Avatar({ text, size = 40 }: { text: string; size?: number }) {
  const c = useColors();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
      <T type="smallStrong" color={c.accent}>{text}</T>
    </View>
  );
}

export function Row({
  children, onPress, last, style,
}: { children: ReactNode; onPress?: () => void; last?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
        pressed && { backgroundColor: c.surface },
        style,
      ]}>
      {children}
    </Pressable>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const c = useColors();
  return (
    <View style={styles.section}>
      <T type="heading" color={c.accent}>{title}</T>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <T type="smallStrong" color={c.accent}>{action}</T>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Button({
  label, onPress, kind = 'primary', icon, style, small,
}: { label: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'outline'; icon?: IconName; style?: StyleProp<ViewStyle>; small?: boolean }) {
  const c = useColors();
  const primary = kind === 'primary';
  const fg = primary ? c.onAccent : kind === 'outline' ? c.accent : c.ink;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary
          ? { backgroundColor: pressed ? c.accentPressed : c.accent }
          : { backgroundColor: pressed ? c.surface : c.card, borderWidth: 1.5, borderColor: kind === 'outline' ? c.accent : c.line },
        small && { paddingVertical: 7, paddingHorizontal: 14 },
        style,
      ]}>
      {icon ? <Icon name={icon} size={small ? 15 : 18} color={fg} /> : null}
      <T type={small ? 'smallStrong' : 'bodyStrong'} color={fg}>{label}</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 2,
    overflow: 'hidden',
  },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.pill },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingHorizontal: Space.lg, paddingVertical: 13 },
  section: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: Space.sm },
  button: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space.sm,
    borderRadius: Radius.pill, paddingVertical: 13, paddingHorizontal: Space.lg,
  },
  chip: { borderWidth: 1.5, borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 6 },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: Space.sm, borderWidth: 1, borderRadius: Radius.md,
    paddingHorizontal: Space.md, paddingVertical: 11, minWidth: 0,
  },
  input: { borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Space.md, paddingVertical: 10 },
  fab: {
    position: 'absolute', bottom: Space.lg, end: Space.lg, flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 20, paddingVertical: 13, borderRadius: Radius.pill,
    shadowOffset: { width: 0, height: 8 }, shadowOpacity: 1, shadowRadius: 20, elevation: 6,
  },
});

/** Selectable rounded chip (filters). */
export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      role="button"
      aria-pressed={!!selected}
      style={[
        styles.chip,
        selected ? { backgroundColor: c.accent, borderColor: c.accent } : { backgroundColor: c.card, borderColor: c.accent },
      ]}>
      <T type="smallStrong" color={selected ? c.onAccent : c.accent}>{label}</T>
    </Pressable>
  );
}

/** Grid option tile used inside sheets (status, method, procedure). */
export function Option({
  children, selected, onPress, disabled, style,
}: { children: ReactNode; selected?: boolean; onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      role="button"
      aria-pressed={!!selected}
      style={({ pressed }) => [
        styles.option,
        { backgroundColor: c.surface, borderColor: c.line },
        selected && { backgroundColor: c.accentSoft, borderColor: c.accent },
        pressed && !selected && { backgroundColor: c.line },
        disabled && { opacity: 0.4 },
        style,
      ]}>
      {children}
    </Pressable>
  );
}

export function Field({
  label, ...input
}: { label: string } & ComponentProps<typeof TextInput>) {
  const c = useColors();
  return (
    <View style={{ gap: 4, flex: 1 }}>
      <T type="small" color={c.muted}>{label}</T>
      <TextInput
        placeholderTextColor={c.faint}
        {...input}
        style={[
          Type.body,
          styles.input,
          { color: c.ink, backgroundColor: c.surface, borderColor: c.line, textAlign: 'right' },
          input.style,
        ]}
      />
    </View>
  );
}

export function Label({ children }: { children: ReactNode }) {
  const c = useColors();
  return <T type="smallStrong" color={c.muted} style={{ marginBottom: -4 }}>{children}</T>;
}

export function Fab({ label, icon = 'add', onPress }: { label: string; icon?: IconName; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.fab, { backgroundColor: pressed ? c.accentPressed : c.accent, shadowColor: c.shadow }]}>
      <Icon name={icon} size={20} color={c.onAccent} />
      <T type="bodyStrong" color={c.onAccent}>{label}</T>
    </Pressable>
  );
}
