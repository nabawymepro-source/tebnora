import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppointmentRow } from '@/components/appointment-row';
import { AppointmentSheet } from '@/components/appointment-sheets';
import { TopBar } from '@/components/top-bar';
import { Avatar, Button, Card, Icon, Row, SectionHeader, T } from '@/components/ui';
import { useClinic } from '@/data/store';
import type { Appointment } from '@/data/types';
import { balance, dayLabel, greeting, initials, money, shortDate } from '@/lib/format';
import { MaxWidth, Radius, Space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export default function Home() {
  const c = useColors();
  const router = useRouter();
  const { today, appts, patients, patient, doctor } = useClinic();
  const [open, setOpen] = useState<Appointment | null>(null);

  const todays = appts.filter((a) => a.date === today).sort((a, b) => a.time.localeCompare(b.time));
  const remaining = todays.filter((a) => a.status === 'booked' || a.status === 'arrived');
  const current = todays.find((a) => a.status === 'arrived') ?? remaining[0];
  const collected = patients.reduce(
    (sum, p) => sum + p.payments.filter((y) => y.at.startsWith(today)).reduce((a, y) => a + y.amount, 0),
    0,
  );
  const owing = patients
    .map((p) => ({ p, b: balance(p) }))
    .filter((x) => x.b.owes > 0)
    .sort((a, b) => b.b.owes - a.b.owes);
  const owed = owing.reduce((a, x) => a + x.b.owes, 0);
  const cp = current ? patient(current.patientId) : undefined;

  return (
    <View style={{ flex: 1 }}>
      <TopBar
        title="عيادة النور"
        subtitle={dayLabel(today, today)}
        start={<Avatar text="ن" size={40} />}
        end={
          <Pressable accessibilityLabel="الإشعارات" hitSlop={8} style={styles.bell}>
            <Icon name="notifications-outline" size={22} color={c.onBrand} />
            <View style={[styles.dot, { backgroundColor: c.bad, borderColor: c.brand }]} />
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.page}>
        <T type="hero">{greeting()} يا د. سارة</T>

        {current && cp ? (
          <Card style={{ gap: Space.md }}>
            <View style={styles.nowTop}>
              <View style={[styles.badge, { backgroundColor: current.status === 'arrived' ? c.warnSoft : c.accentSoft }]}>
                <View style={[styles.liveDot, { backgroundColor: current.status === 'arrived' ? c.warn : c.accent }]} />
                <T type="tiny" color={current.status === 'arrived' ? c.warn : c.accent}>
                  {current.status === 'arrived' ? 'في الانتظار دلوقتي' : 'الميعاد الجاي'}
                </T>
              </View>
              <T type="smallStrong" color={c.muted} style={{ fontVariant: ['tabular-nums'] }}>النهارده {current.time}</T>
            </View>
            <View style={styles.nowMid}>
              <Avatar text={initials(cp.name)} size={52} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T type="title" numberOfLines={1}>{cp.name}</T>
                <T type="small" color={c.muted} numberOfLines={1}>{current.reason} · {doctor(current.doctorId).name}</T>
              </View>
            </View>
            <View style={styles.nowBtns}>
              <Button small label="افتح الملف" onPress={() => router.push(`/patient/${cp.id}`)} />
              <Button small kind="outline" label="غيّر الحالة" onPress={() => setOpen(current)} />
            </View>
          </Card>
        ) : null}

        <View style={styles.stats}>
          <Stat icon="calendar" color={c.accent} label="مواعيد" value={String(todays.length)} />
          <Stat icon="wallet" color={c.ok} label="اتحصل" value={collected.toLocaleString('en-US')} unit="ج" />
          <Stat icon="alert-circle" color={c.bad} label="متأخرات" value={owed.toLocaleString('en-US')} unit="ج" valueColor={c.bad} />
        </View>

        <SectionHeader title="باقي النهارده" action="كل المواعيد" onAction={() => router.navigate('/appointments')} />
        <Card padded={false}>
          {remaining.length ? (
            remaining.map((a, i) => <AppointmentRow key={a.id} appt={a} last={i === remaining.length - 1} onPress={() => setOpen(a)} />)
          ) : (
            <View style={styles.empty}>
              <T type="small" color={c.muted}>خلصت مواعيد النهارده</T>
            </View>
          )}
        </Card>

        <SectionHeader title="عليهم فلوس" action="الكل" onAction={() => router.navigate('/money')} />
        <Card padded={false}>
          {owing.slice(0, 3).map((x, i, arr) => (
            <Row key={x.p.id} last={i === arr.length - 1} onPress={() => router.push(`/patient/${x.p.id}?tab=money`)}>
              <Avatar text={initials(x.p.name)} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T type="bodyStrong" numberOfLines={1}>{x.p.name}</T>
                <T type="small" color={c.muted}>
                  آخر دفعة: {x.p.payments.length ? shortDate(x.p.payments[x.p.payments.length - 1].at) : 'مفيش'}
                </T>
              </View>
              <T type="bodyStrong" color={c.bad} style={{ fontVariant: ['tabular-nums'] }}>{money(x.b.owes)}</T>
            </Row>
          ))}
        </Card>
      </ScrollView>
      <AppointmentSheet appt={open} onClose={() => setOpen(null)} />
    </View>
  );
}

function Stat({
  icon, color, label, value, unit, valueColor,
}: { icon: 'calendar' | 'wallet' | 'alert-circle'; color: string; label: string; value: string; unit?: string; valueColor?: string }) {
  const c = useColors();
  return (
    <Card style={styles.stat}>
      <View style={styles.statHead}>
        <Icon name={icon} size={14} color={color} />
        <T type="tiny" color={color}>{label}</T>
      </View>
      <View style={styles.statVal}>
        <T type="number" numberOfLines={1} color={valueColor}>{value}</T>
        {unit ? <T type="small" color={c.muted}>{unit}</T> : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  page: { padding: Space.lg, gap: Space.md, width: '100%', maxWidth: MaxWidth, alignSelf: 'center', paddingBottom: Space.xl },
  bell: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 8, end: 9, width: 9, height: 9, borderRadius: 5, borderWidth: 2 },
  nowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 3, borderRadius: Radius.pill },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  nowMid: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  nowBtns: { flexDirection: 'row', gap: Space.sm },
  stats: { flexDirection: 'row', gap: Space.sm },
  stat: { flex: 1, gap: 4, paddingVertical: Space.md, paddingHorizontal: Space.md },
  statHead: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statVal: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  empty: { padding: Space.xl, alignItems: 'center' },
});
