import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar, Card, Icon, Row, SectionHeader, T } from '@/components/ui';
import { METHOD_LABEL } from '@/data/labels';
import { useClinic } from '@/data/store';
import type { PayMethod } from '@/data/types';
import { balance, initials, money, shortDate } from '@/lib/format';
import { MaxWidth, Radius, Space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const METHODS: PayMethod[] = ['cash', 'vodafone_cash', 'instapay', 'card'];

export default function Money() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { today, patients } = useClinic();
  const month = today.slice(0, 7);

  const pays = patients.flatMap((p) => p.payments.map((y) => ({ ...y, p })));
  const sum = (xs: { amount: number }[]) => xs.reduce((a, x) => a + x.amount, 0);
  const todayTotal = sum(pays.filter((y) => y.at.startsWith(today)));
  const monthPays = pays.filter((y) => y.at.startsWith(month));
  const monthTotal = sum(monthPays);
  const byMethod = METHODS.map((m, i) => ({ m, total: sum(monthPays.filter((y) => y.method === m)), shade: 1 - i * 0.22 }));
  const rows = patients.map((p) => ({ p, b: balance(p) }));
  const owing = rows.filter((x) => x.b.owes > 0).sort((a, b) => b.b.owes - a.b.owes);
  const owed = owing.reduce((a, x) => a + x.b.owes, 0);
  const pipeline = rows.reduce((a, x) => a + x.b.remainingPlan, 0);
  const recent = [...pays].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const monthName = new Date(`${month}-01T12:00:00`).toLocaleDateString('ar-EG-u-nu-latn', { month: 'long' });

  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingTop: insets.top + Space.lg, paddingBottom: Space.xl }]}>
      <View style={{ gap: 2 }}>
        <T type="hero">الفلوس</T>
        <T type="small" color={c.muted}>ملخص العيادة · شهر {monthName}</T>
      </View>

      <View style={[styles.hero, { backgroundColor: c.accent }]}>
        <T type="small" color={c.onAccent} style={{ opacity: 0.85 }}>اتحصل الشهر ده</T>
        <T type="hero" color={c.onAccent} style={{ fontVariant: ['tabular-nums'] }}>{money(monthTotal)}</T>
        <View style={[styles.bar, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
          {byMethod.filter((x) => x.total).map((x) => (
            <View
              key={x.m}
              style={{ flex: x.total, backgroundColor: c.onAccent, opacity: x.shade }}
            />
          ))}
        </View>
        <View style={styles.legend}>
          {byMethod.map((x) => (
            <View key={x.m} style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: c.onAccent, opacity: x.shade }]} />
              <T type="tiny" color={c.onAccent}>{METHOD_LABEL[x.m]} {x.total.toLocaleString('en-US')}</T>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.stats}>
        <Card style={styles.stat}>
          <Icon name="today-outline" size={18} color={c.ok} />
          <T type="number" numberOfLines={1}>{todayTotal.toLocaleString('en-US')}</T>
          <T type="small" color={c.muted}>النهارده</T>
        </Card>
        <Card style={styles.stat}>
          <Icon name="alert-circle-outline" size={18} color={c.bad} />
          <T type="number" numberOfLines={1} color={c.bad}>{owed.toLocaleString('en-US')}</T>
          <T type="small" color={c.muted}>متأخرات</T>
        </Card>
        <Card style={styles.stat}>
          <Icon name="hourglass-outline" size={18} color={c.info} />
          <T type="number" numberOfLines={1}>{pipeline.toLocaleString('en-US')}</T>
          <T type="small" color={c.muted}>شغل لسه</T>
        </Card>
      </View>

      <SectionHeader title="مين عليه فلوس" />
      <Card padded={false}>
        {owing.length ? (
          owing.map((x, i) => (
            <Row key={x.p.id} last={i === owing.length - 1} onPress={() => router.push(`/patient/${x.p.id}?tab=money`)}>
              <Avatar text={initials(x.p.name)} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T type="bodyStrong" numberOfLines={1}>{x.p.name}</T>
                <T type="small" color={c.muted} style={{ fontVariant: ['tabular-nums'] }}>
                  اتعمل {money(x.b.charged)} · دفع {money(x.b.paid)}
                </T>
              </View>
              <T type="bodyStrong" color={c.bad} style={{ fontVariant: ['tabular-nums'] }}>{money(x.b.owes)}</T>
            </Row>
          ))
        ) : (
          <View style={styles.empty}><T type="small" color={c.muted}>محدش عليه فلوس</T></View>
        )}
      </Card>

      <SectionHeader title="آخر الدفعات" />
      <Card padded={false}>
        {recent.map((y, i) => (
          <Row key={y.id} last={i === recent.length - 1} onPress={() => router.push(`/patient/${y.p.id}?tab=money`)}>
            <View style={[styles.payIcon, { backgroundColor: c.okSoft }]}>
              <Icon name="arrow-down" size={16} color={c.ok} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T type="bodyStrong" numberOfLines={1}>{y.p.name}</T>
              <T type="small" color={c.muted}>{METHOD_LABEL[y.method]} · {shortDate(y.at)}</T>
            </View>
            <T type="bodyStrong" color={c.ok} style={{ fontVariant: ['tabular-nums'] }}>{money(y.amount)}</T>
          </Row>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: Space.lg, gap: Space.md, width: '100%', maxWidth: MaxWidth, alignSelf: 'center' },
  hero: { borderRadius: Radius.xl, padding: Space.lg + 2, gap: Space.sm },
  bar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Space.md, rowGap: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  swatch: { width: 8, height: 8, borderRadius: 2 },
  stats: { flexDirection: 'row', gap: Space.sm },
  stat: { flex: 1, gap: 2, paddingVertical: Space.md, paddingHorizontal: Space.md },
  empty: { padding: Space.xl, alignItems: 'center' },
  payIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
