import type { Colors } from '@/theme/tokens';

import type { ApptStatus, PayMethod, ToothState } from './types';

export const STATUS_LABEL: Record<ApptStatus, string> = {
  booked: 'محجوز',
  arrived: 'وصل',
  done: 'خلص',
  no_show: 'ماجاش',
};

export function statusColors(c: Colors, s: ApptStatus) {
  switch (s) {
    case 'booked':
      return { fg: c.info, bg: c.infoSoft };
    case 'arrived':
      return { fg: c.warn, bg: c.warnSoft };
    case 'done':
      return { fg: c.ok, bg: c.okSoft };
    case 'no_show':
      return { fg: c.bad, bg: c.badSoft };
  }
}

export const METHOD_LABEL: Record<PayMethod, string> = {
  cash: 'كاش',
  vodafone_cash: 'فودافون كاش',
  instapay: 'إنستاباي',
  card: 'فيزا',
};

export const TOOTH_STATES: { id: ToothState; label: string }[] = [
  { id: 'healthy', label: 'سليمة' },
  { id: 'caries', label: 'تسوس' },
  { id: 'filled', label: 'حشو' },
  { id: 'rct', label: 'عصب' },
  { id: 'crown', label: 'تاج' },
  { id: 'implant', label: 'زرعة' },
  { id: 'missing', label: 'مخلوعة' },
];

export function toothFill(c: Colors, s: ToothState | undefined) {
  switch (s) {
    case 'caries':
      return c.tCaries;
    case 'filled':
      return c.tFilled;
    case 'rct':
      return c.tRct;
    case 'crown':
      return c.tCrown;
    case 'implant':
      return c.tImplant;
    case 'missing':
      return 'transparent';
    default:
      return c.tHealthy;
  }
}
