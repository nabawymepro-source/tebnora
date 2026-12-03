import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { STATUS_LABEL, statusColors } from '@/data/labels';
import { DOCTORS, useClinic } from '@/data/store';
import type { Appointment, ApptStatus } from '@/data/types';
import { dayLabel, initials } from '@/lib/format';
import { Radius, Space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { Sheet } from './sheet';
import { useToast } from './toast';
import { Avatar, Button, Field, Icon, Label, Option, Pill, T } from './ui';

const STATUSES: ApptStatus[] = ['booked', 'arrived', 'done', 'no_show'];

/** Tap on an appointment: change status, remind, or open the patient file. */
export function AppointmentSheet({ appt, onClose }: { appt: Appointment | null; onClose: () => void }) {
  const c = useColors();
  const router = useRouter();
  const toast = useToast();
  const { patient, doctor, dispatch, appts } = useClinic();
  const live = appt ? appts.find((a) => a.id === appt.id) ?? appt : null;
  const p = live ? patient(live.patientId) : undefined;
  const d = live ? doctor(live.doctorId) : undefined;
  return (
    <Sheet
      open={!!live}
      onClose={onClose}
      title={p?.name}
      subtitle={live && d ? `${live.time} · ${live.reason} · ${d.name} · كرسي ${d.chair}` : undefined}>
      <Label>غيّر الحالة</Label>
      <View style={styles.grid}>
        {STATUSES.map((s) => {
          const sc = statusColors(c, s);
          return (
            <Option
              key={s}
              selected={live?.status === s}
              style={styles.half}
              onPress={() => {
                if (!live) return;
                dispatch({ type: 'setStatus', id: live.id, status: s });
                onClose();
                toast(`الحالة بقت: ${STATUS_LABEL[s]}`);
              }}>
              <Pill label={STATUS_LABEL[s]} fg={sc.fg} bg={sc.bg} />
            </Option>
          );
        })}
      </View>
      <View style={styles.row}>
        <Button
          kind="ghost"
          icon="logo-whatsapp"
          label="فكّره"
          style={{ flex: 1 }}
          onPress={() => toast('في الإصدار التاني: تذكير تلقائي على واتساب قبل الميعاد بيوم')}
        />
        <Button
          label="افتح الملف"
          icon="document-text-outline"
          style={{ flex: 1.4 }}
          onPress={() => {
            onClose();
            if (p) router.push(`/patient/${p.id}`);
          }}
        />
      </View>
    </Sheet>
  );
}

// Half-hour slots across a typical Egyptian clinic day (afternoon/evening heavy).
const SLOTS = Array.from({ length: 24 }, (_, i) => {
  const m = 10 * 60 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${m % 60 ? '30' : '00'}`;
});

/** New appointment on a given day: patient, doctor, free slot, reason. */
export function NewAppointmentSheet({ open, date, onClose }: { open: boolean; date: string; onClose: () => void }) {
  const c = useColors();
  const toast = useToast();
  const { patients, appts, today, dispatch } = useClinic();
  const [query, setQuery] = useState('');
  const [pid, setPid] = useState<string | null>(null);
  const [doctorId, setDoctorId] = useState(DOCTORS[0].id);
  const [time, setTime] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const q = query.trim().replace(/\s/g, '');
  const matches = patients
    .filter((p) => !q || p.name.replace(/\s/g, '').includes(q) || p.phone.replace(/\s/g, '').includes(q))
    .slice(0, 4);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const taken = (did: string) =>
    new Set(appts.filter((a) => a.date === date && a.doctorId === did && a.status !== 'no_show').map((a) => a.time));
  const chosen = patients.find((p) => p.id === pid);

  const reset = () => {
    setQuery(''); setPid(null); setTime(null); setReason(''); setDoctorId(DOCTORS[0].id); setExpanded({});
  };
  const close = () => { reset(); onClose(); };
  const save = () => {
    if (!pid) return toast('اختار المريض الأول');
    if (!time) return toast('اختار الساعة');
    dispatch({ type: 'addAppt', appt: { patientId: pid, doctorId, date, time, reason: reason.trim() || 'كشف' } });
    toast(`اتحجز ${chosen?.name ?? ''} الساعة ${time} مع ${DOCTORS.find((d) => d.id === doctorId)?.name ?? ''}`);
    close();
  };

  return (
    <Sheet open={open} onClose={close} title="ميعاد جديد" subtitle={dayLabel(date, today)}>
      <Label>المريض</Label>
      {chosen ? (
        <Option selected onPress={() => setPid(null)}>
          <Avatar text={initials(chosen.name)} size={32} />
          <T type="bodyStrong" style={{ flex: 1 }}>{chosen.name}</T>
          <T type="small" color={c.accent}>غيّر</T>
        </Option>
      ) : (
        <View style={{ gap: Space.sm }}>
          <Field label="دوّر بالاسم أو الموبايل" value={query} onChangeText={setQuery} placeholder="مثلاً: منى أو 0111" />
          {matches.map((p) => (
            <Option key={p.id} onPress={() => setPid(p.id)}>
              <Avatar text={initials(p.name)} size={32} />
              <T type="body" style={{ flex: 1 }}>{p.name}</T>
              <T type="small" color={c.muted} style={{ fontVariant: ['tabular-nums'] }}>{p.phone}</T>
            </Option>
          ))}
        </View>
      )}

      <Label>اختار الدكتور والساعة</Label>
      {DOCTORS.map((d) => {
        const busy = taken(d.id);
        const free = SLOTS.filter((t) => !busy.has(t));
        const shown = expanded[d.id] ? free : free.slice(0, 8);
        return (
          <View key={d.id} style={[styles.docCard, { borderColor: c.line, backgroundColor: c.surface }]}>
            <View style={styles.docHead}>
              <Avatar text={d.name.replace('د. ', '').slice(0, 1)} size={36} />
              <View style={{ flex: 1 }}>
                <T type="bodyStrong">{d.name}</T>
                <T type="small" color={c.muted}>كرسي {d.chair} · {free.length} ميعاد فاضي</T>
              </View>
            </View>
            <View style={styles.slots}>
              {shown.map((s) => {
                const on = doctorId === d.id && time === s;
                return (
                  <Pressable
                    key={s}
                    onPress={() => { setDoctorId(d.id); setTime(s); }}
                    style={({ pressed }) => [
                      styles.slot,
                      { backgroundColor: on ? c.brand : pressed ? c.accentPressed : c.accent },
                    ]}>
                    {on ? <Icon name="checkmark" size={13} color={c.onAccent} /> : null}
                    <T type="smallStrong" color={c.onAccent} style={{ fontVariant: ['tabular-nums'] }}>{s}</T>
                  </Pressable>
                );
              })}
              {free.length > 8 ? (
                <Pressable onPress={() => setExpanded({ ...expanded, [d.id]: !expanded[d.id] })} style={[styles.slot, styles.more, { borderColor: c.accent }]}>
                  <T type="smallStrong" color={c.accent}>{expanded[d.id] ? 'أقل' : `كمان ${free.length - 8}`}</T>
                </Pressable>
              ) : null}
            </View>
          </View>
        );
      })}

      <Field label="السبب" value={reason} onChangeText={setReason} placeholder="مثلاً: حشو 36" />
      <Button label="احجز" icon="checkmark" onPress={save} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  half: { flexBasis: '47%', flexGrow: 1 },
  docCard: { borderWidth: 1, borderRadius: Radius.lg, padding: Space.md, gap: Space.md },
  docHead: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  slot: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.pill, minWidth: 72, justifyContent: 'center' },
  more: { borderWidth: 1.5, backgroundColor: 'transparent' },
  row: { flexDirection: 'row', gap: Space.sm, marginTop: Space.xs },
});
