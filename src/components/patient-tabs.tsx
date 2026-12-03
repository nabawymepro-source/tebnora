import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { METHOD_LABEL, TOOTH_STATES, toothFill } from '@/data/labels';
import { PROCEDURES, useClinic } from '@/data/store';
import type { Patient, PayMethod, ToothState } from '@/data/types';
import { balance, money, shortDate } from '@/lib/format';
import { Radius, Space, Type } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { Sheet } from './sheet';
import { useToast } from './toast';
import { ToothChart } from './tooth-chart';
import { Button, Card, Field, Icon, Label, Option, Row, SectionHeader, T } from './ui';

const num = { fontVariant: ['tabular-nums' as const] };

function Kv({ k, v, color, strong }: { k: string; v: string; color?: string; strong?: boolean }) {
  const c = useColors();
  return (
    <View style={styles.kv}>
      <T type={strong ? 'heading' : 'body'} color={strong ? c.ink : c.muted}>{k}</T>
      <T type={strong ? 'heading' : 'bodyStrong'} color={color} style={num}>{v}</T>
    </View>
  );
}

function Check({ on }: { on: boolean }) {
  const c = useColors();
  return (
    <View style={[styles.box, { borderColor: on ? c.accent : c.faint, backgroundColor: on ? c.accent : 'transparent' }]}>
      {on ? <Icon name="checkmark" size={14} color={c.onAccent} /> : null}
    </View>
  );
}

/* ---------------- Chart ---------------- */

export function ChartTab({ p }: { p: Patient }) {
  const c = useColors();
  const toast = useToast();
  const { dispatch } = useClinic();
  const [sel, setSel] = useState<number | null>(null);
  const planned = new Set(p.plan.filter((x) => !x.done && x.tooth).map((x) => x.tooth as number));
  const items = sel ? p.plan.filter((x) => x.tooth === sel) : [];
  const cur: ToothState = (sel && p.teeth[sel]) || 'healthy';

  return (
    <>
      <Card style={{ gap: Space.sm, paddingHorizontal: Space.sm }}>
        <View style={styles.chartHead}>
          <T type="heading">مخطط الأسنان</T>
          <View style={[styles.seg, { backgroundColor: c.surface, borderColor: c.line }]}>
            {(['adult', 'child'] as const).map((d) => (
              <Pressable
                key={d}
                onPress={() => dispatch({ type: 'setDentition', pid: p.id, dentition: d })}
                style={[styles.segBtn, p.dentition === d && { backgroundColor: c.card }]}>
                <T type={p.dentition === d ? 'smallStrong' : 'small'} color={p.dentition === d ? c.ink : c.muted}>
                  {d === 'adult' ? 'دائم' : 'لبني'}
                </T>
              </Pressable>
            ))}
          </View>
        </View>
        <ToothChart dentition={p.dentition} teeth={p.teeth} planned={planned} selected={sel} onPress={setSel} />
      </Card>
      <T type="small" color={c.muted}>دوس على أي سنة علشان تسجل حالتها أو تضيف لها إجراء في خطة العلاج.</T>

      <Sheet open={sel !== null} onClose={() => setSel(null)} title={`سنة ${sel ?? ''}`}>
        <Label>حالتها دلوقتي</Label>
        <View style={styles.grid}>
          {TOOTH_STATES.map((s) => (
            <Option
              key={s.id}
              selected={cur === s.id}
              style={styles.half}
              onPress={() => sel && dispatch({ type: 'setTooth', pid: p.id, tooth: sel, state: s.id })}>
              <View
                style={[styles.swatch, { backgroundColor: toothFill(c, s.id), borderColor: c.tStroke }, s.id === 'missing' && { borderStyle: 'dashed' }]}
              />
              <T type="body">{s.label}</T>
            </Option>
          ))}
        </View>
        {items.length ? (
          <>
            <Label>عليها في الخطة</Label>
            <Card padded={false}>
              {items.map((x, i) => (
                <Row key={x.id} last={i === items.length - 1}>
                  <T type="body" style={{ flex: 1 }}>{x.name}</T>
                  <T type="small" color={x.done ? c.ok : c.warn}>{x.done ? 'اتعمل' : 'لسه'}</T>
                  <T type="bodyStrong" style={num}>{money(x.price)}</T>
                </Row>
              ))}
            </Card>
          </>
        ) : null}
        <Label>أضف إجراء للخطة</Label>
        <View style={styles.grid}>
          {PROCEDURES.filter((x) => x.id !== 'exam' && x.id !== 'scale').map((x) => (
            <Option
              key={x.id}
              style={styles.half}
              onPress={() => {
                if (!sel) return;
                dispatch({ type: 'addItem', pid: p.id, procedureId: x.id, tooth: sel });
                toast(`اتضاف ${x.name} لسنة ${sel}`);
                setSel(null);
              }}>
              <T type="body" style={{ flex: 1 }} numberOfLines={1}>{x.name}</T>
              <T type="tiny" color={c.muted} style={num}>{x.price.toLocaleString('en-US')}</T>
            </Option>
          ))}
        </View>
        <Button kind="ghost" label="تمام" onPress={() => setSel(null)} />
      </Sheet>
    </>
  );
}

/* ---------------- Plan ---------------- */

export function PlanTab({ p }: { p: Patient }) {
  const c = useColors();
  const toast = useToast();
  const { dispatch } = useClinic();
  const [adding, setAdding] = useState(false);
  const [tooth, setTooth] = useState('');
  const b = balance(p);

  return (
    <>
      <Card padded={false}>
        {p.plan.length ? (
          p.plan.map((x, i) => (
            <Row
              key={x.id}
              last={i === p.plan.length - 1}
              onPress={() => {
                dispatch({ type: 'toggleItem', pid: p.id, itemId: x.id });
                toast(x.done ? `${x.name}: رجع لسه` : `${x.name} اتعمل · اتضاف لحساب المريض`);
              }}>
              <Check on={x.done} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T type="bodyStrong" color={x.done ? c.muted : c.ink} style={x.done && { textDecorationLine: 'line-through' }}>
                  {x.name}
                </T>
                <T type="small" color={c.muted}>{x.done ? 'اتعمل' : 'لسه'}</T>
              </View>
              {x.tooth ? (
                <View style={[styles.toothTag, { backgroundColor: c.surface, borderColor: c.line }]}>
                  <T type="tiny" style={num}>{x.tooth}</T>
                </View>
              ) : null}
              <T type="bodyStrong" style={num}>{money(x.price)}</T>
              {!x.done ? (
                <Pressable
                  hitSlop={8}
                  accessibilityLabel="شيل من الخطة"
                  onPress={() => dispatch({ type: 'removeItem', pid: p.id, itemId: x.id })}>
                  <Icon name="close-circle-outline" size={20} color={c.faint} />
                </Pressable>
              ) : null}
            </Row>
          ))
        ) : (
          <View style={styles.empty}><T type="small" color={c.muted}>مفيش خطة علاج لسه</T></View>
        )}
      </Card>

      <Card style={{ gap: Space.sm }}>
        <Kv k="إجمالي الإجراءات" v={money(b.planTotal)} />
        <View style={[styles.kv, { alignItems: 'center' }]}>
          <T type="body" color={c.muted}>خصم</T>
          <TextInput
            value={p.discount ? String(p.discount) : ''}
            placeholder="0"
            placeholderTextColor={c.faint}
            keyboardType="number-pad"
            onChangeText={(t) => dispatch({ type: 'setDiscount', pid: p.id, amount: Number(t.replace(/\D/g, '')) || 0 })}
            style={[Type.bodyStrong, styles.discount, { color: c.ink, backgroundColor: c.surface, borderColor: c.line }]}
          />
        </View>
        <View style={[styles.divider, { backgroundColor: c.line }]} />
        <Kv k="عرض السعر" v={money(b.quote)} color={c.accent} strong />
      </Card>

      <View style={styles.btns}>
        <Button kind="ghost" icon="add" label="إجراء" style={{ flex: 1 }} onPress={() => setAdding(true)} />
        <Button
          icon="share-outline"
          label="ابعت عرض السعر"
          style={{ flex: 2 }}
          onPress={() => toast('قريب: عرض السعر PDF يتبعت للمريض على واتساب')}
        />
      </View>

      <Sheet open={adding} onClose={() => setAdding(false)} title="إجراء جديد">
        <Field
          label="رقم السنة (اختياري)"
          value={tooth}
          onChangeText={(t) => setTooth(t.replace(/\D/g, '').slice(0, 2))}
          keyboardType="number-pad"
          placeholder="مثلاً 36"
        />
        <Label>الإجراء</Label>
        <View style={styles.grid}>
          {PROCEDURES.map((x) => (
            <Option
              key={x.id}
              style={styles.half}
              onPress={() => {
                const n = Number(tooth);
                const valid = n >= 11 && n <= 85 && n % 10 >= 1 && n % 10 <= 8;
                if (tooth && !valid) return toast('رقم السنة مش صح (نظام FDI: 11 لـ 48 أو 51 لـ 85)');
                dispatch({ type: 'addItem', pid: p.id, procedureId: x.id, tooth: tooth ? n : null });
                toast(`اتضاف ${x.name}`);
                setTooth('');
                setAdding(false);
              }}>
              <T type="body" style={{ flex: 1 }} numberOfLines={1}>{x.name}</T>
              <T type="tiny" color={c.muted} style={num}>{x.price.toLocaleString('en-US')}</T>
            </Option>
          ))}
        </View>
      </Sheet>
    </>
  );
}

/* ---------------- Money ---------------- */

const METHODS: PayMethod[] = ['cash', 'vodafone_cash', 'instapay', 'card'];

export function MoneyTab({ p }: { p: Patient }) {
  const c = useColors();
  const toast = useToast();
  const { dispatch } = useClinic();
  const b = balance(p);
  const [paying, setPaying] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PayMethod>('cash');

  const open = () => {
    setAmount(b.owes ? String(b.owes) : '');
    setMethod('cash');
    setPaying(true);
  };
  const save = () => {
    const a = Number(amount);
    if (!a || a <= 0) return toast('اكتب المبلغ الأول');
    dispatch({ type: 'pay', pid: p.id, amount: a, method });
    toast(`اتسجل ${money(a)} ${METHOD_LABEL[method]}`);
    setPaying(false);
  };

  return (
    <>
      <Card style={{ gap: Space.sm }}>
        <Kv k="الشغل اللي اتعمل" v={money(b.charged)} />
        <Kv k="دفع" v={money(b.paid)} color={c.ok} />
        <View style={[styles.divider, { backgroundColor: c.line }]} />
        <Kv k="عليه دلوقتي" v={money(b.owes)} color={b.owes ? c.bad : c.ok} strong />
        <Kv k="باقي الخطة (لسه ماتعملش)" v={money(b.remainingPlan)} />
      </Card>
      <Button icon="cash-outline" label="سجّل دفعة" onPress={open} />

      <SectionHeader title="الدفعات" />
      <Card padded={false}>
        {p.payments.length ? (
          [...p.payments].reverse().map((y, i) => (
            <Row key={y.id} last={i === p.payments.length - 1}>
              <View style={[styles.payIcon, { backgroundColor: c.okSoft }]}>
                <Icon name="arrow-down" size={16} color={c.ok} />
              </View>
              <View style={{ flex: 1 }}>
                <T type="bodyStrong" style={num}>{money(y.amount)}</T>
                <T type="small" color={c.muted}>{METHOD_LABEL[y.method]}</T>
              </View>
              <T type="small" color={c.muted}>{shortDate(y.at)}</T>
            </Row>
          ))
        ) : (
          <View style={styles.empty}><T type="small" color={c.muted}>لسه مفيش دفعات</T></View>
        )}
      </Card>

      <Sheet open={paying} onClose={() => setPaying(false)} title="سجّل دفعة" subtitle={p.name}>
        <Field
          label="المبلغ"
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/\D/g, ''))}
          keyboardType="number-pad"
          placeholder="0"
          style={[Type.title, num]}
        />
        <Label>طريقة الدفع</Label>
        <View style={styles.grid}>
          {METHODS.map((m) => (
            <Option key={m} selected={method === m} style={styles.half} onPress={() => setMethod(m)}>
              <T type="body">{METHOD_LABEL[m]}</T>
            </Option>
          ))}
        </View>
        <Button icon="checkmark" label="سجّل الدفعة" onPress={save} />
      </Sheet>
    </>
  );
}

/* ---------------- Info ---------------- */

export function InfoTab({ p }: { p: Patient }) {
  const c = useColors();
  const toast = useToast();
  const { dispatch } = useClinic();
  return (
    <>
      <Card style={{ gap: Space.sm }}>
        <Kv k="الموبايل" v={p.phone || '—'} />
        <Kv k="السن" v={p.age ? `${p.age} سنة` : '—'} />
        <Kv k="أمراض مزمنة" v={p.history || 'مفيش'} />
        <Kv k="حساسية" v={p.allergies || 'مفيش'} color={p.allergies ? c.bad : undefined} />
        <Kv k="رقم الملف" v={String(p.fileNo)} />
      </Card>
      <Option
        selected={p.consent}
        style={{ alignItems: 'flex-start', backgroundColor: p.consent ? c.accentSoft : c.card }}
        onPress={() => {
          dispatch({ type: 'setConsent', pid: p.id, consent: !p.consent });
          toast(p.consent ? 'اتشالت الموافقة' : 'اتسجلت الموافقة');
        }}>
        <Check on={p.consent} />
        <View style={{ flex: 1, gap: 2 }}>
          <T type="bodyStrong">موافقة المريض على حفظ بياناته الطبية</T>
          <T type="small" color={c.muted}>مطلوبة بقانون حماية البيانات الشخصية قبل ما نسجل أي بيانات صحية.</T>
        </View>
      </Option>
    </>
  );
}

const styles = StyleSheet.create({
  kv: { flexDirection: 'row', justifyContent: 'space-between', gap: Space.md },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: 2 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  seg: { flexDirection: 'row', borderWidth: 1, borderRadius: Radius.sm, padding: 2 },
  segBtn: { paddingHorizontal: 12, paddingVertical: 3, borderRadius: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  half: { flexBasis: '47%', flexGrow: 1 },
  swatch: { width: 14, height: 14, borderRadius: 4, borderWidth: 1 },
  toothTag: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 6 },
  discount: { width: 120, borderWidth: 1, borderRadius: Radius.sm, paddingVertical: 6, paddingHorizontal: 10, textAlign: 'center' },
  btns: { flexDirection: 'row', gap: Space.sm },
  empty: { padding: Space.xl, alignItems: 'center' },
  payIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
