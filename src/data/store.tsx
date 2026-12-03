// In-memory clinic store with sample data. This stands in for Supabase until
// the project is connected; screens only talk to the store through useClinic().
import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';

import { addDays, isoDate } from '@/lib/format';

import type {
  Appointment,
  ApptStatus,
  Dentition,
  Doctor,
  PayMethod,
  Patient,
  Procedure,
  ToothState,
} from './types';

export const DOCTORS: Doctor[] = [
  { id: 'd1', name: 'د. سارة', chair: 1 },
  { id: 'd2', name: 'د. كريم', chair: 2 },
];

export const PROCEDURES: Procedure[] = [
  { id: 'exam', name: 'كشف', price: 300 },
  { id: 'scale', name: 'تنظيف جير', price: 800 },
  { id: 'fill', name: 'حشو عادي', price: 600 },
  { id: 'cfill', name: 'حشو تجميلي', price: 900 },
  { id: 'rct', name: 'علاج عصب', price: 2500 },
  { id: 'crown', name: 'تاج زيركون', price: 6000 },
  { id: 'ext', name: 'خلع', price: 500 },
  { id: 'sext', name: 'خلع جراحي', price: 1500 },
  { id: 'implant', name: 'زرعة', price: 18000 },
];

let seq = 1000;
const id = (p: string) => `${p}${++seq}`;

function seed(today: string) {
  const ago = (days: number) => `${addDays(today, -days)}T12:00:00`;
  const patients: Patient[] = [
    {
      id: 'p1', fileNo: 1001, name: 'أحمد سمير', phone: '0100 123 4567', age: 34,
      allergies: 'حساسية من البنسلين', history: 'ضغط عالي', consent: true, dentition: 'adult',
      teeth: { 16: 'rct', 36: 'filled', 46: 'caries', 18: 'missing', 27: 'caries' },
      plan: [
        { id: 't1', name: 'علاج عصب', tooth: 16, price: 2500, done: true },
        { id: 't2', name: 'تاج زيركون', tooth: 16, price: 6000, done: false },
        { id: 't3', name: 'حشو تجميلي', tooth: 36, price: 900, done: true },
        { id: 't4', name: 'حشو عادي', tooth: 46, price: 600, done: false },
      ],
      discount: 0,
      payments: [{ id: 'y1', amount: 2000, method: 'cash', at: ago(8) }],
    },
    {
      id: 'p2', fileNo: 1002, name: 'منى عادل', phone: '0111 222 3344', age: 28,
      allergies: '', history: '', consent: true, dentition: 'adult',
      teeth: { 11: 'caries', 21: 'filled' },
      plan: [
        { id: 't5', name: 'تنظيف جير', tooth: null, price: 800, done: true },
        { id: 't6', name: 'حشو تجميلي', tooth: 11, price: 900, done: false },
      ],
      discount: 0,
      payments: [{ id: 'y2', amount: 800, method: 'instapay', at: `${today}T10:40:00` }],
    },
    {
      id: 'p3', fileNo: 1003, name: 'محمود فتحي', phone: '0122 987 6543', age: 52,
      allergies: '', history: 'سكر', consent: true, dentition: 'adult',
      teeth: { 46: 'implant', 36: 'crown', 37: 'rct', 48: 'missing', 38: 'missing' },
      plan: [{ id: 't7', name: 'زرعة', tooth: 46, price: 18000, done: true }],
      discount: 1000,
      payments: [
        { id: 'y3', amount: 5000, method: 'card', at: ago(31) },
        { id: 'y4', amount: 4000, method: 'cash', at: ago(17) },
      ],
    },
    {
      id: 'p4', fileNo: 1004, name: 'هبة مصطفى', phone: '0155 444 7788', age: 23,
      allergies: '', history: '', consent: true, dentition: 'adult',
      teeth: { 38: 'missing', 48: 'caries' },
      plan: [
        { id: 't8', name: 'خلع جراحي', tooth: 38, price: 1500, done: true },
        { id: 't9', name: 'خلع جراحي', tooth: 48, price: 1500, done: false },
      ],
      discount: 0,
      payments: [],
    },
    {
      id: 'p5', fileNo: 1005, name: 'يوسف خالد', phone: '0109 333 1212', age: 9,
      allergies: '', history: '', consent: true, dentition: 'child',
      teeth: { 75: 'caries', 84: 'caries', 64: 'filled' },
      plan: [
        { id: 't10', name: 'حشو عادي', tooth: 75, price: 600, done: false },
        { id: 't11', name: 'حشو عادي', tooth: 84, price: 600, done: false },
      ],
      discount: 0,
      payments: [],
    },
    {
      id: 'p6', fileNo: 1006, name: 'سلمى إبراهيم', phone: '0128 555 0101', age: 31,
      allergies: '', history: '', consent: false, dentition: 'adult',
      teeth: {}, plan: [], discount: 0, payments: [],
    },
  ];
  const appts: Appointment[] = [
    { id: 'a1', patientId: 'p2', doctorId: 'd1', date: today, time: '10:00', reason: 'تنظيف جير', status: 'done' },
    { id: 'a2', patientId: 'p1', doctorId: 'd1', date: today, time: '11:00', reason: 'مقاس تاج 16', status: 'done' },
    { id: 'a3', patientId: 'p4', doctorId: 'd2', date: today, time: '12:30', reason: 'متابعة خلع 38', status: 'no_show' },
    { id: 'a4', patientId: 'p5', doctorId: 'd1', date: today, time: '14:00', reason: 'حشو 75', status: 'arrived' },
    { id: 'a5', patientId: 'p3', doctorId: 'd2', date: today, time: '15:00', reason: 'متابعة زرعة 46', status: 'booked' },
    { id: 'a6', patientId: 'p6', doctorId: 'd1', date: today, time: '17:00', reason: 'كشف أول مرة', status: 'booked' },
    { id: 'a7', patientId: 'p1', doctorId: 'd1', date: today, time: '18:30', reason: 'حشو 46', status: 'booked' },
    { id: 'a8', patientId: 'p2', doctorId: 'd1', date: addDays(today, 1), time: '11:00', reason: 'حشو تجميلي 11', status: 'booked' },
    { id: 'a9', patientId: 'p4', doctorId: 'd2', date: addDays(today, 1), time: '13:00', reason: 'خلع جراحي 48', status: 'booked' },
  ];
  return { patients, appts };
}

type State = { today: string; patients: Patient[]; appts: Appointment[] };

type Action =
  | { type: 'setStatus'; id: string; status: ApptStatus }
  | { type: 'addAppt'; appt: Omit<Appointment, 'id' | 'status'> }
  | { type: 'addPatient'; patient: Pick<Patient, 'name' | 'phone' | 'age' | 'allergies' | 'consent'>; newId: string }
  | { type: 'setTooth'; pid: string; tooth: number; state: ToothState }
  | { type: 'setDentition'; pid: string; dentition: Dentition }
  | { type: 'addItem'; pid: string; procedureId: string; tooth: number | null }
  | { type: 'toggleItem'; pid: string; itemId: string }
  | { type: 'removeItem'; pid: string; itemId: string }
  | { type: 'setDiscount'; pid: string; amount: number }
  | { type: 'pay'; pid: string; amount: number; method: PayMethod }
  | { type: 'setConsent'; pid: string; consent: boolean };

function updatePatient(s: State, pid: string, fn: (p: Patient) => Patient): State {
  return { ...s, patients: s.patients.map((p) => (p.id === pid ? fn(p) : p)) };
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'setStatus':
      return { ...s, appts: s.appts.map((x) => (x.id === a.id ? { ...x, status: a.status } : x)) };
    case 'addAppt':
      return { ...s, appts: [...s.appts, { ...a.appt, id: id('a'), status: 'booked' }] };
    case 'addPatient': {
      const fileNo = Math.max(1000, ...s.patients.map((p) => p.fileNo)) + 1;
      const p: Patient = {
        ...a.patient, id: a.newId, fileNo, history: '', dentition: a.patient.age < 12 ? 'child' : 'adult',
        teeth: {}, plan: [], discount: 0, payments: [],
      };
      return { ...s, patients: [p, ...s.patients] };
    }
    case 'setTooth':
      return updatePatient(s, a.pid, (p) => {
        const teeth = { ...p.teeth };
        if (a.state === 'healthy') delete teeth[a.tooth];
        else teeth[a.tooth] = a.state;
        return { ...p, teeth };
      });
    case 'setDentition':
      return updatePatient(s, a.pid, (p) => ({ ...p, dentition: a.dentition }));
    case 'addItem': {
      const pr = PROCEDURES.find((x) => x.id === a.procedureId);
      if (!pr) return s;
      return updatePatient(s, a.pid, (p) => ({
        ...p,
        plan: [...p.plan, { id: id('t'), name: pr.name, tooth: a.tooth, price: pr.price, done: false }],
      }));
    }
    case 'toggleItem':
      return updatePatient(s, a.pid, (p) => ({
        ...p, plan: p.plan.map((x) => (x.id === a.itemId ? { ...x, done: !x.done } : x)),
      }));
    case 'removeItem':
      return updatePatient(s, a.pid, (p) => ({ ...p, plan: p.plan.filter((x) => x.id !== a.itemId) }));
    case 'setDiscount':
      return updatePatient(s, a.pid, (p) => ({ ...p, discount: Math.max(0, a.amount) }));
    case 'pay':
      return updatePatient(s, a.pid, (p) => ({
        ...p,
        payments: [...p.payments, { id: id('y'), amount: a.amount, method: a.method, at: new Date().toISOString() }],
      }));
    case 'setConsent':
      return updatePatient(s, a.pid, (p) => ({ ...p, consent: a.consent }));
  }
}

type Ctx = State & {
  dispatch: (a: Action) => void;
  patient: (id: string) => Patient | undefined;
  doctor: (id: string) => Doctor;
  newId: () => string;
};
const ClinicContext = createContext<Ctx | null>(null);

export function ClinicProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => {
    const today = isoDate(new Date());
    return { today, ...seed(today) };
  });
  const value = useMemo<Ctx>(
    () => ({
      ...state,
      dispatch,
      patient: (pid) => state.patients.find((p) => p.id === pid),
      doctor: (did) => DOCTORS.find((d) => d.id === did) ?? DOCTORS[0],
      newId: () => id('p'),
    }),
    [state],
  );
  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>;
}

export function useClinic() {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used inside ClinicProvider');
  return ctx;
}
