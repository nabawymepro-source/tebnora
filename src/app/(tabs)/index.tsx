import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppointmentRow } from '@/components/appointment-row';
import { Avatar, Card, Icon, Row, SectionHeader, T } from '@/components/ui';
import { useClinic } from '@/data/store';
import { balance, dayLabel, greeting, initials, money, shortDate } from '@/lib/format';
import { MaxWidth, Radius, Space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export default function Home() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { today, appts, patients, patient, doctor } = useClinic();

  const todays = appts.filter((a) => a.date === today).sort((a, b) => a.time.localeCompare(b.time));
  const remaining = todays.filter((a) => a.status === 'booked' || a.status === 'arrived');
  const current = todays.find((a) => a.status === 'arrived') ?? remaining[0];
  const doneCount = todays.filter((a) => a.status === 'done').length;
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
    <ScrollView
      style={{ backgroundColor: c.ground }}
      contentContainerStyle={[styles.page, { paddingTop: insets.top + Space.lg, paddingBottom: Space.xl }]}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 2 }}>
          <T type="small" color={c.muted}>{dayLabel(today, today)}</T>
          <T type="hero">{greeting()} يا د. سارة</T>
        </View>
        <Pressable
          accessibilityLabel="الإشعارات"
          style={[styles.iconBtn, { backgroundColor: c.card, borderColor: c.line }]}>
          <Icon name="notifications-outline" size={20} />
          <View style={[styles.dot, { backgroundColor: c.bad, borderColor: c.card }]} />
        </Pressable>
      </View>

      {current && cp ? (
        <Pressable
          onPress={() => router.push(`/patient/${cp.id}`)}
          style={({ pressed }) => [styles.now, { backgroundColor: pressed ? c.accentPressed : c.accent }]}>
          <View style={styles.nowTop}>
            <View style={[styles.nowBadge, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
              <View style={[styles.liveDot, { backgroundColor: c.onAccent }]} />
              <T type="tiny" color={c.onAccent}>
                {current.status === 'arrived' ? 'في الانتظار دلوقتي' : 'الميعاد الجاي'}
              </T>
            </View>
            <T type="smallStrong" color={c.onAccent} style={{ fontVariant: ['tabular-nums'] }}>
              {current.time}
            </T>
          </View>
          <T type="title" color={c.onAccent}>{cp.name}</T>
          <View style={styles.nowBottom}>
            <T type="small" color={c.onAccent} style={{ opacity: 0.85, flex: 1 }}>
              {current.reason} · {doctor(current.doctorId).name}
            </T>
            <View style={[styles.nowCta, { backgroundColor: c.onAccent }]}>
              <T type="smallStrong" color={c.accent}>افتح الملف</T>
              <Icon name="chevron-back" size={14} color={c.accent} />
            </View>
          </View>
        </Pressable>
      ) : null}

      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Icon name="calendar-outline" size={18} color={c.accent} />
          <T type="number">{todays.length}</T>
          <T type="small" color={c.muted}>مواعيد النهارده</T>
        </Card>
        <Card style={styles.stat}>
          <Icon name="wallet-outline" size={18} color={c.ok} />
          <T type="number" numberOfLines={1}>{collected.toLocaleString('en-US')}</T>
          <T type="small" color={c.muted}>جنيه اتحصلوا</T>
        </Card>
        <Card style={styles.stat}>
          <Icon name="alert-circle-outline" size={18} color={c.bad} />
          <T type="number" numberOfLines={1} color={c.bad}>{owed.toLocaleString('en-US')}</T>
          <T type="small" color={c.muted}>جنيه متأخرات</T>
        </Card>
      </View>

      <SectionHeader title="باقي النهارده" action="كل المواعيد" onAction={() => router.navigate('/appointments')} />
      <Card padded={false}>
        {remaining.length ? (
          remaining.map((a, i) => (
            <AppointmentRow key={a.id} appt={a} last={i === remaining.length - 1} onPress={() => router.push(`/patient/${a.patientId}`)} />
          ))
        ) : (
          <View style={styles.empty}>
            <T type="small" color={c.muted}>خلصت مواعيد النهارده</T>
          </View>
        )}
      </Card>

      <SectionHeader title="عليهم فلوس" action="الكل" onAction={() => router.navigate('/money')} />
      <Card padded={false}>
        {owing.slice(0, 3).map((x, i, arr) => (
          <Row key={x.p.id} last={i === arr.length - 1} onPress={() => router.push(`/patient/${x.p.id}`)}>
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
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: Space.lg, gap: Space.md, width: '100%', maxWidth: MaxWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Space.md, marginBottom: Space.xs },
  iconBtn: { width: 44, height: 44, borderRadius: Radius.md, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 10, end: 11, width: 9, height: 9, borderRadius: 5, borderWidth: 2 },
  now: { borderRadius: Radius.xl, padding: Space.lg + 2, gap: Space.sm },
  nowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nowBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  nowBottom: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  nowCta: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radius.pill },
  stats: { flexDirection: 'row', gap: Space.sm },
  stat: { flex: 1, gap: 2, paddingVertical: Space.md, paddingHorizontal: Space.md },
  empty: { padding: Space.xl, alignItems: 'center' },
});
