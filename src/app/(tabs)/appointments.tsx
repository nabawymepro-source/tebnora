import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppointmentRow } from '@/components/appointment-row';
import { AppointmentSheet, NewAppointmentSheet } from '@/components/appointment-sheets';
import { Card, Chip, Fab, Icon, Pill, T } from '@/components/ui';
import { STATUS_LABEL, statusColors } from '@/data/labels';
import { DOCTORS, useClinic } from '@/data/store';
import type { Appointment, ApptStatus } from '@/data/types';
import { addDays, dayLabel } from '@/lib/format';
import { MaxWidth, Radius, Space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const STATUSES: ApptStatus[] = ['booked', 'arrived', 'done', 'no_show'];

export default function Appointments() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { today, appts } = useClinic();
  const [date, setDate] = useState(today);
  const [doc, setDoc] = useState<string | 'all'>('all');
  const [open, setOpen] = useState<Appointment | null>(null);
  const [adding, setAdding] = useState(false);

  const ofDay = appts.filter((a) => a.date === date);
  const list = ofDay.filter((a) => doc === 'all' || a.doctorId === doc).sort((a, b) => a.time.localeCompare(b.time));
  const counts = STATUSES.map((s) => [s, ofDay.filter((a) => a.status === s).length] as const).filter(([, n]) => n > 0);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={[styles.page, { paddingTop: insets.top + Space.lg, paddingBottom: 96 }]}>
        <View style={{ gap: 2 }}>
          <T type="hero">المواعيد</T>
          <T type="small" color={c.muted}>{ofDay.length ? `${ofDay.length} ميعاد في اليوم ده` : 'مفيش مواعيد'}</T>
        </View>

        <View style={[styles.daybar, { backgroundColor: c.card, borderColor: c.line }]}>
          <Pressable
            accessibilityLabel="اليوم اللي قبله"
            onPress={() => setDate(addDays(date, -1))}
            style={({ pressed }) => [styles.dayBtn, { backgroundColor: pressed ? c.line : c.surface }]}>
            <Icon name="chevron-forward" size={18} />
          </Pressable>
          <Pressable onPress={() => setDate(today)} style={{ flex: 1, alignItems: 'center' }}>
            <T type="bodyStrong">{dayLabel(date, today)}</T>
            {date !== today ? <T type="tiny" color={c.accent}>ارجع للنهارده</T> : null}
          </Pressable>
          <Pressable
            accessibilityLabel="اليوم اللي بعده"
            onPress={() => setDate(addDays(date, 1))}
            style={({ pressed }) => [styles.dayBtn, { backgroundColor: pressed ? c.line : c.surface }]}>
            <Icon name="chevron-back" size={18} />
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="كل الدكاترة" selected={doc === 'all'} onPress={() => setDoc('all')} />
          {DOCTORS.map((d) => (
            <Chip key={d.id} label={d.name} selected={doc === d.id} onPress={() => setDoc(d.id)} />
          ))}
        </ScrollView>

        {counts.length ? (
          <View style={styles.chips}>
            {counts.map(([s, n]) => {
              const sc = statusColors(c, s);
              return <Pill key={s} label={`${STATUS_LABEL[s]} ${n}`} fg={sc.fg} bg={sc.bg} />;
            })}
          </View>
        ) : null}

        <Card padded={false}>
          {list.length ? (
            list.map((a, i) => <AppointmentRow key={a.id} appt={a} last={i === list.length - 1} onPress={() => setOpen(a)} />)
          ) : (
            <View style={styles.empty}>
              <Icon name="calendar-clear-outline" size={28} color={c.faint} />
              <T type="body" color={c.muted} style={{ textAlign: 'center' }}>مفيش مواعيد في اليوم ده</T>
              <T type="small" color={c.faint} style={{ textAlign: 'center' }}>دوس «ميعاد جديد» علشان تحجز</T>
            </View>
          )}
        </Card>
      </ScrollView>

      <Fab label="ميعاد جديد" onPress={() => setAdding(true)} />
      <AppointmentSheet appt={open} onClose={() => setOpen(null)} />
      <NewAppointmentSheet open={adding} date={date} onClose={() => setAdding(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: Space.lg, gap: Space.md, width: '100%', maxWidth: MaxWidth, alignSelf: 'center' },
  daybar: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, borderWidth: StyleSheet.hairlineWidth, borderRadius: Radius.md, padding: 6 },
  dayBtn: { width: 38, height: 38, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  empty: { padding: Space.xl, alignItems: 'center', gap: 6 },
});
