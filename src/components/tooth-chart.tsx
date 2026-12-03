import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';

import { TOOTH_STATES, toothFill } from '@/data/labels';
import type { Dentition, ToothState } from '@/data/types';
import { Radius, Space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { T } from './ui';

// FDI rows as seen facing the patient: the patient's right is on the viewer's left.
const ARCHES: Record<Dentition, { upper: boolean; label: string; teeth: number[] }[]> = {
  adult: [
    { upper: true, label: 'فوق · يمين المريض', teeth: [18, 17, 16, 15, 14, 13, 12, 11] },
    { upper: true, label: 'فوق · شمال المريض', teeth: [21, 22, 23, 24, 25, 26, 27, 28] },
    { upper: false, label: 'تحت · يمين المريض', teeth: [48, 47, 46, 45, 44, 43, 42, 41] },
    { upper: false, label: 'تحت · شمال المريض', teeth: [31, 32, 33, 34, 35, 36, 37, 38] },
  ],
  child: [
    { upper: true, label: 'فوق · يمين المريض', teeth: [55, 54, 53, 52, 51] },
    { upper: true, label: 'فوق · شمال المريض', teeth: [61, 62, 63, 64, 65] },
    { upper: false, label: 'تحت · يمين المريض', teeth: [85, 84, 83, 82, 81] },
    { upper: false, label: 'تحت · شمال المريض', teeth: [71, 72, 73, 74, 75] },
  ],
};

const isMolar = (n: number) => (n > 50 ? n % 10 >= 4 : n % 10 >= 6);

/** One tooth drawn as crown + roots; lower teeth are flipped so roots point down. */
function ToothGlyph({ n, state, upper }: { n: number; state?: ToothState; upper: boolean }) {
  const c = useColors();
  const molar = isMolar(n);
  const w = molar ? 26 : 20;
  const x0 = (32 - w) / 2;
  const missing = state === 'missing';
  const dash = missing ? '3 3' : undefined;
  const stroke = c.tStroke;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 32 46" style={!upper && { transform: [{ scaleY: -1 }] }}>
      {state === 'implant' ? (
        <>
          <Path d="M14 24v18h4V24" fill="none" stroke={stroke} strokeWidth={1.4} />
          <Path d="M13 28h6M13 32h6M13.5 36h5" stroke={stroke} strokeWidth={1.4} />
        </>
      ) : molar ? (
        <Path
          d={`M${x0 + 3} 24 L${x0 + 6} 42 L${x0 + 10} 26 M${32 - x0 - 3} 24 L${32 - x0 - 6} 42 L${32 - x0 - 10} 26`}
          fill="none" stroke={stroke} strokeWidth={1.4} strokeDasharray={dash}
        />
      ) : (
        <Path d={`M${x0 + 4} 24 L16 43 L${32 - x0 - 4} 24`} fill="none" stroke={stroke} strokeWidth={1.4} strokeDasharray={dash} />
      )}
      {state === 'rct' ? <Line x1={16} y1={10} x2={16} y2={42} stroke={c.tRct} strokeWidth={2.2} /> : null}
      <Rect
        x={x0} y={4} width={w} height={21} rx={molar ? 6 : 8}
        fill={missing ? 'none' : toothFill(c, state)} stroke={stroke} strokeWidth={1.4} strokeDasharray={dash}
      />
    </Svg>
  );
}

export function ToothChart({
  dentition, teeth, planned, selected, onPress,
}: {
  dentition: Dentition;
  teeth: Record<number, ToothState>;
  planned: Set<number>;
  selected: number | null;
  onPress: (n: number) => void;
}) {
  const c = useColors();
  const arches = ARCHES[dentition];
  return (
    <View style={{ gap: 4 }}>
      {arches.map((arch, i) => (
        <View key={arch.label} style={{ gap: 2 }}>
          {i === 2 ? <View style={[styles.midline, { borderColor: c.tStroke }]} /> : null}
          <View style={styles.archLabel}>
            <T type="tiny" color={c.muted}>{arch.label}</T>
          </View>
          <View style={[styles.row, arch.teeth.length === 5 && styles.rowChild]}>
            {arch.teeth.map((n) => {
              const state = teeth[n];
              const label = TOOTH_STATES.find((s) => s.id === (state ?? 'healthy'))?.label;
              return (
                <Pressable
                  key={n}
                  onPress={() => onPress(n)}
                  accessibilityLabel={`سنة ${n}: ${label}`}
                  style={({ pressed }) => [
                    styles.tooth,
                    !arch.upper && { flexDirection: 'column-reverse' },
                    (selected === n || pressed) && { backgroundColor: c.accentSoft },
                  ]}>
                  <View style={styles.glyph}>
                    <ToothGlyph n={n} state={state} upper={arch.upper} />
                  </View>
                  <T type="tiny" color={selected === n ? c.accent : c.muted} style={{ fontVariant: ['tabular-nums'] }}>{n}</T>
                  {planned.has(n) ? (
                    <View style={[styles.dot, { backgroundColor: c.warn, borderColor: c.card }, arch.upper ? { top: 2 } : { bottom: 2 }]} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <View style={styles.legend}>
        {TOOTH_STATES.slice(1).map((s) => (
          <View key={s.id} style={styles.legendItem}>
            <View
              style={[
                styles.swatch,
                { backgroundColor: toothFill(c, s.id), borderColor: c.tStroke },
                s.id === 'missing' && { borderStyle: 'dashed' },
              ]}
            />
            <T type="tiny" color={c.muted}>{s.label}</T>
          </View>
        ))}
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: c.warn, borderRadius: 5, borderWidth: 0 }]} />
          <T type="tiny" color={c.muted}>عليها شغل</T>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Teeth always run left to right in FDI order, even in the RTL app.
  row: { flexDirection: 'row', direction: 'ltr', gap: 3 },
  rowChild: { width: '66%', alignSelf: 'center' },
  archLabel: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  midline: { borderTopWidth: 1, borderStyle: 'dashed', marginVertical: 4 },
  tooth: { flex: 1, alignItems: 'center', gap: 1, borderRadius: Radius.sm, paddingVertical: 3 },
  glyph: { width: '100%', maxWidth: 34, aspectRatio: 32 / 46 },
  dot: { position: 'absolute', right: 3, width: 9, height: 9, borderRadius: 5, borderWidth: 1.5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Space.md, rowGap: 4, marginTop: Space.sm, paddingHorizontal: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  swatch: { width: 10, height: 10, borderRadius: 3, borderWidth: 1 },
});
