export type ToothState = 'healthy' | 'caries' | 'filled' | 'rct' | 'crown' | 'implant' | 'missing';
export type ApptStatus = 'booked' | 'arrived' | 'done' | 'no_show';
export type PayMethod = 'cash' | 'vodafone_cash' | 'instapay' | 'card';
export type Dentition = 'adult' | 'child';

export type Doctor = { id: string; name: string; chair: number };

export type Procedure = { id: string; name: string; price: number };

export type TreatmentItem = {
  id: string;
  name: string;
  tooth: number | null;
  price: number;
  done: boolean;
};

export type Payment = { id: string; amount: number; method: PayMethod; at: string };

export type Patient = {
  id: string;
  fileNo: number;
  name: string;
  phone: string;
  age: number;
  allergies: string;
  history: string;
  consent: boolean;
  dentition: Dentition;
  teeth: Record<number, ToothState>;
  plan: TreatmentItem[];
  discount: number;
  payments: Payment[];
};

export type Appointment = {
  id: string;
  patientId: string;
  doctorId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  reason: string;
  status: ApptStatus;
};
