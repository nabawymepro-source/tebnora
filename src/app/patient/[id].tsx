import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TopBar } from '@/components/top-bar';
import { ChartTab, InfoTab, MoneyTab, PlanTab } from '@/components/patient-tabs';
import { Avatar, Button, Icon, T } from '@/components/ui';
import { useClinic } from '@/data/store';
import { balance, initials } from '@/lib/format';
import { MaxWidth, Radius, Space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

const TABS = [
  { id: 'chart', label: 'المخطط' },
  { id: 'plan', label: 'الخطة' },
  { id: 'money', label: 'الفلوس' },
  { id: 'info', label: 'البيانات' },
] as const;
type Tab = (typeof TABS)[number]['id'];

export default function PatientFile() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id, tab: initial } = useLocalSearchParams<{ id: string; tab?: string }>();
  const { patient } = useClinic();
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.id === initial) ? (initial as Tab) : 'chart');
  const p = patient(id);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!p) {
    return (
      <View style={[styles.missing, { paddingTop: insets.top }]}>
        <T type="title">المريض ده مش موجود</T>
        <Button kind="ghost" label="ارجع" onPress={back} />
      </View>
    );
  }
  const owes = balance(p).owes > 0;

  return (
    <View style={{ flex: 1 }}>
      <TopBar
        title={p.name}
        subtitle={`${p.age ? `${p.age} سنة · ` : ''}ملف رقم ${p.fileNo}`}
        start={
          <Pressable accessibilityLabel="رجوع" onPress={back} hitSlop={8} style={styles.back}>
            <Icon name="chevron-forward" size={24} color={c.onBrand} />
          </Pressable>
        }
        end={<Avatar text={initials(p.name)} size={40} />}
      />
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.page, { paddingTop: Space.lg, paddingBottom: insets.bottom + Space.xxl }]}>
      {p.allergies ? (
        <View style={[styles.alert, { backgroundColor: c.badSoft }]}>
          <Icon name="warning" size={16} color={c.bad} />
          <T type="smallStrong" color={c.bad}>{p.allergies}</T>
        </View>
      ) : null}
      {!p.consent ? (
        <Pressable onPress={() => setTab('info')} style={[styles.alert, { backgroundColor: c.warnSoft }]}>
          <Icon name="shield-outline" size={16} color={c.warn} />
          <T type="smallStrong" color={c.warn} style={{ flex: 1 }}>لسه مفيش موافقة على حفظ البيانات الطبية</T>
          <Icon name="chevron-back" size={14} color={c.warn} />
        </Pressable>
      ) : null}

      <View role="tablist" style={[styles.tabs, { backgroundColor: c.card, borderColor: c.line }]}>
        {TABS.map((t) => {
          const on = tab === t.id;
          return (
            <Pressable
              key={t.id}
              role="tab"
              aria-selected={on}
              onPress={() => setTab(t.id)}
              style={[styles.tab, on && { backgroundColor: c.accentSoft }]}>
              <T type={on ? 'smallStrong' : 'small'} color={on ? c.accent : c.muted}>{t.label}</T>
              {t.id === 'money' && owes ? <View style={[styles.oweDot, { backgroundColor: c.bad }]} /> : null}
            </Pressable>
          );
        })}
      </View>

      {tab === 'chart' ? <ChartTab p={p} /> : null}
      {tab === 'plan' ? <PlanTab p={p} /> : null}
      {tab === 'money' ? <MoneyTab p={p} /> : null}
      {tab === 'info' ? <InfoTab p={p} /> : null}
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: Space.lg, gap: Space.md, width: '100%', maxWidth: MaxWidth, alignSelf: 'center' },
  back: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  alert: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, borderRadius: Radius.md, paddingHorizontal: Space.md, paddingVertical: 9 },
  tabs: { flexDirection: 'row', borderWidth: StyleSheet.hairlineWidth, borderRadius: Radius.pill, padding: 3, gap: 3 },
  tab: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: Radius.pill },
  oweDot: { width: 6, height: 6, borderRadius: 3 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Space.md },
});
