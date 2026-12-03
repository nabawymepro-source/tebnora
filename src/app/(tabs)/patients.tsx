import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet } from '@/components/sheet';
import { useToast } from '@/components/toast';
import { Avatar, Button, Card, Fab, Field, Icon, Option, Row, T } from '@/components/ui';
import { useClinic } from '@/data/store';
import { balance, initials, money } from '@/lib/format';
import { MaxWidth, Radius, Space, Type } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

export default function Patients() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { patients } = useClinic();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);

  const needle = q.trim().replace(/\s/g, '');
  const list = patients.filter(
    (p) => !needle || p.name.replace(/\s/g, '').includes(needle) || p.phone.replace(/\s/g, '').includes(needle) || String(p.fileNo) === needle,
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.page, { paddingTop: insets.top + Space.lg, paddingBottom: 96 }]}>
        <View style={{ gap: 2 }}>
          <T type="hero">المرضى</T>
          <T type="small" color={c.muted}>{patients.length} مريض</T>
        </View>

        <View style={[styles.search, { backgroundColor: c.card, borderColor: c.line }]}>
          <Icon name="search" size={18} color={c.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="دوّر بالاسم أو الموبايل أو رقم الملف"
            placeholderTextColor={c.faint}
            style={[Type.body, { flex: 1, color: c.ink, textAlign: 'right', paddingVertical: 10 }]}
          />
        </View>

        <Card padded={false}>
          {list.length ? (
            list.map((p, i) => {
              const b = balance(p);
              return (
                <Row key={p.id} last={i === list.length - 1} onPress={() => router.push(`/patient/${p.id}`)}>
                  <Avatar text={initials(p.name)} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <T type="bodyStrong" numberOfLines={1}>{p.name}</T>
                    <T type="small" color={c.muted} numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>
                      {p.age} سنة · {p.phone}
                    </T>
                  </View>
                  {p.allergies ? <Icon name="warning" size={16} color={c.bad} /> : null}
                  {b.owes ? (
                    <T type="smallStrong" color={c.bad} style={{ fontVariant: ['tabular-nums'] }}>{money(b.owes)}</T>
                  ) : null}
                </Row>
              );
            })
          ) : (
            <View style={styles.empty}>
              <T type="body" color={c.muted}>مفيش مريض بالاسم ده</T>
              <Button kind="ghost" icon="person-add-outline" label="سجّله كمريض جديد" onPress={() => setAdding(true)} />
            </View>
          )}
        </Card>
      </ScrollView>
      <Fab label="مريض جديد" icon="person-add" onPress={() => setAdding(true)} />
      <NewPatientSheet key={adding ? 'open' : 'closed'} open={adding} initialName={list.length ? '' : q.trim()} onClose={() => setAdding(false)} />
    </View>
  );
}

function NewPatientSheet({ open, initialName, onClose }: { open: boolean; initialName: string; onClose: () => void }) {
  const c = useColors();
  const toast = useToast();
  const router = useRouter();
  const { dispatch, newId } = useClinic();
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [allergies, setAllergies] = useState('');
  const [consent, setConsent] = useState(false);

  const close = () => {
    onClose();
  };
  const save = () => {
    const n = name.trim();
    if (!n) return toast('اكتب اسم المريض');
    const digits = phone.replace(/\D/g, '');
    if (digits && !/^01[0125]\d{8}$/.test(digits)) return toast('رقم الموبايل لازم يبقى 11 رقم ويبدأ بـ 01');
    if (!consent) return toast('لازم موافقة المريض قبل ما نسجل بياناته الطبية');
    const id = newId();
    dispatch({
      type: 'addPatient',
      newId: id,
      patient: { name: n, phone: digits ? `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}` : '', age: Number(age) || 0, allergies: allergies.trim(), consent },
    });
    toast(`اتسجل ${n}`);
    close();
    router.push(`/patient/${id}`);
  };

  return (
    <Sheet open={open} onClose={close} title="مريض جديد">
      <Field label="الاسم" value={name} onChangeText={setName} placeholder="الاسم بالكامل" />
      <View style={{ flexDirection: 'row', gap: Space.sm }}>
        <View style={{ flex: 2 }}>
          <Field label="الموبايل" value={phone} onChangeText={setPhone} placeholder="01xxxxxxxxx" keyboardType="phone-pad" style={{ textAlign: 'left', writingDirection: 'ltr' }} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="السن" value={age} onChangeText={(t) => setAge(t.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" />
        </View>
      </View>
      <Field label="حساسية من أدوية (لو فيه)" value={allergies} onChangeText={setAllergies} placeholder="مثلاً: البنسلين" />
      <Option selected={consent} onPress={() => setConsent(!consent)} style={{ alignItems: 'flex-start' }}>
        <View style={[styles.box, { borderColor: consent ? c.accent : c.faint, backgroundColor: consent ? c.accent : 'transparent' }]}>
          {consent ? <Icon name="checkmark" size={14} color={c.onAccent} /> : null}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T type="bodyStrong">المريض وافق على حفظ بياناته الطبية</T>
          <T type="small" color={c.muted}>مطلوبة بقانون حماية البيانات الشخصية قبل تسجيل أي بيانات صحية.</T>
        </View>
      </Option>
      <Button label="احفظ وافتح الملف" icon="checkmark" onPress={save} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: Space.lg, gap: Space.md, width: '100%', maxWidth: MaxWidth, alignSelf: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Space.md },
  empty: { padding: Space.xl, alignItems: 'center', gap: Space.md },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
});
