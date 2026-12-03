import { View } from 'react-native';

import { STATUS_LABEL, statusColors } from '@/data/labels';
import { useClinic } from '@/data/store';
import type { Appointment } from '@/data/types';
import { Space } from '@/theme/tokens';
import { useColors } from '@/theme/use-colors';

import { Pill, Row, T } from './ui';

export function AppointmentRow({ appt, last, onPress }: { appt: Appointment; last?: boolean; onPress?: () => void }) {
  const c = useColors();
  const { patient, doctor } = useClinic();
  const p = patient(appt.patientId);
  const d = doctor(appt.doctorId);
  const sc = statusColors(c, appt.status);
  return (
    <Row last={last} onPress={onPress}>
      <View style={{ width: 54, alignItems: 'center' }}>
        <T type="heading" style={{ fontVariant: ['tabular-nums'] }}>{appt.time}</T>
      </View>
      <View style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: sc.fg, opacity: 0.6 }} />
      <View style={{ flex: 1, minWidth: 0, gap: 2, paddingStart: Space.xs }}>
        <T type="bodyStrong" numberOfLines={1}>{p?.name ?? '—'}</T>
        <T type="small" color={c.muted} numberOfLines={1}>
          {appt.reason} · {d.name} · كرسي {d.chair}
        </T>
      </View>
      <Pill label={STATUS_LABEL[appt.status]} fg={sc.fg} bg={sc.bg} />
    </Row>
  );
}
