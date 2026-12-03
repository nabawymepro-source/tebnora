-- Clinic app: initial schema.
-- Every clinic-owned row carries clinic_id. Row Level Security lets a user see
-- and change a row only when they are a member of that clinic with a role that
-- allows the action.

-- ---------- types ----------
create type member_role as enum ('owner', 'doctor', 'reception');
create type appt_status as enum ('booked', 'arrived', 'done', 'no_show', 'cancelled');
create type tooth_state as enum ('healthy', 'caries', 'filled', 'rct', 'crown', 'implant', 'missing');
create type pay_method as enum ('cash', 'vodafone_cash', 'instapay', 'card', 'other');

-- ---------- tables ----------
create table clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  phone text,
  address text,
  currency text not null default 'EGP',
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);

create table members (
  clinic_id uuid not null references clinics(id) on delete cascade,
  user_id uuid not null,
  role member_role not null,
  display_name text not null,
  created_at timestamptz not null default now(),
  primary key (clinic_id, user_id)
);
create index on members (user_id);

create table patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id) on delete cascade,
  file_no integer not null,
  full_name text not null check (length(full_name) between 1 and 120),
  phone text,
  birth_year smallint check (birth_year between 1900 and 2100),
  sex text check (sex in ('m', 'f')),
  allergies text,
  medical_history text,
  notes text,
  dentition text not null default 'adult' check (dentition in ('adult', 'child')),
  consent_at timestamptz,          -- written consent to store health data (Law 151/2020)
  created_at timestamptz not null default now(),
  unique (clinic_id, file_no),
  unique (clinic_id, id)
);
create index on patients (clinic_id, full_name);
create index on patients (clinic_id, phone);

-- Price list per clinic.
create table procedures (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id) on delete cascade,
  name text not null,
  price numeric(12,2) not null check (price >= 0),
  duration_min smallint not null default 30 check (duration_min > 0),
  active boolean not null default true,
  unique (clinic_id, id)
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id) on delete cascade,
  patient_id uuid not null,
  doctor_id uuid not null,
  chair smallint not null default 1 check (chair between 1 and 20),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  status appt_status not null default 'booked',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  foreign key (clinic_id, patient_id) references patients(clinic_id, id) on delete cascade,
  foreign key (clinic_id, doctor_id) references members(clinic_id, user_id)
);
create index on appointments (clinic_id, starts_at);

-- Current state of each tooth (FDI number). One row per tooth that is not healthy.
create table tooth_charts (
  clinic_id uuid not null references clinics(id) on delete cascade,
  patient_id uuid not null,
  tooth smallint not null check (
    (tooth between 11 and 18) or (tooth between 21 and 28) or (tooth between 31 and 38) or (tooth between 41 and 48)
    or (tooth between 51 and 55) or (tooth between 61 and 65) or (tooth between 71 and 75) or (tooth between 81 and 85)),
  state tooth_state not null,
  updated_at timestamptz not null default now(),
  updated_by uuid not null default auth.uid(),
  primary key (patient_id, tooth),
  foreign key (clinic_id, patient_id) references patients(clinic_id, id) on delete cascade
);

-- Treatment plan items. done_at set = work performed = charged to the patient.
create table treatment_items (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id) on delete cascade,
  patient_id uuid not null,
  procedure_id uuid,
  name text not null,                 -- copied from procedure so later price-list edits don't rewrite history
  tooth smallint,
  price numeric(12,2) not null check (price >= 0),
  doctor_id uuid,
  done_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (clinic_id, patient_id) references patients(clinic_id, id) on delete cascade,
  foreign key (clinic_id, procedure_id) references procedures(clinic_id, id)
);
create index on treatment_items (clinic_id, patient_id);

create table discounts (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id) on delete cascade,
  patient_id uuid not null,
  amount numeric(12,2) not null check (amount > 0),
  note text,
  created_at timestamptz not null default now(),
  foreign key (clinic_id, patient_id) references patients(clinic_id, id) on delete cascade
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references clinics(id) on delete cascade,
  patient_id uuid not null,
  amount numeric(12,2) not null check (amount > 0),
  method pay_method not null default 'cash',
  paid_at timestamptz not null default now(),
  received_by uuid not null default auth.uid(),
  note text,
  foreign key (clinic_id, patient_id) references patients(clinic_id, id) on delete cascade
);
create index on payments (clinic_id, paid_at);

-- Who saw or changed what (required for health data). Written by triggers only.
create table audit_log (
  id bigserial primary key,
  clinic_id uuid not null,
  user_id uuid,
  table_name text not null,
  row_id text,
  action text not null,
  at timestamptz not null default now()
);
create index on audit_log (clinic_id, at);

-- ---------- helpers ----------
-- security definer so policies can read members without recursing into members' own RLS.
create or replace function has_role(c uuid, roles member_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from members m where m.clinic_id = c and m.user_id = auth.uid() and m.role = any(roles));
$$;
create or replace function is_member(c uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from members m where m.clinic_id = c and m.user_id = auth.uid());
$$;

-- Creating a clinic makes the creator its owner.
create or replace function on_clinic_created() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into members (clinic_id, user_id, role, display_name)
  values (new.id, new.created_by, 'owner', coalesce(current_setting('request.jwt.claims', true)::json->>'email', 'owner'));
  return new;
end $$;
create trigger clinic_owner after insert on clinics for each row execute function on_clinic_created();

-- File numbers count up per clinic, starting at 1001.
create or replace function next_file_no() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.file_no is null then
    perform pg_advisory_xact_lock(hashtext(new.clinic_id::text));
    select coalesce(max(file_no), 1000) + 1 into new.file_no from patients where clinic_id = new.clinic_id;
  end if;
  return new;
end $$;
create trigger patient_file_no before insert on patients for each row execute function next_file_no();

create or replace function write_audit() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  r := coalesce(new, old);
  insert into audit_log (clinic_id, user_id, table_name, row_id, action)
  values (r.clinic_id, auth.uid(), tg_table_name, coalesce(to_jsonb(r)->>'id', to_jsonb(r)->>'patient_id'), lower(tg_op));
  return null;
end $$;
create trigger audit after insert or update or delete on patients for each row execute function write_audit();
create trigger audit after insert or update or delete on tooth_charts for each row execute function write_audit();
create trigger audit after insert or update or delete on treatment_items for each row execute function write_audit();
create trigger audit after insert or update or delete on payments for each row execute function write_audit();
create trigger audit after insert or update or delete on discounts for each row execute function write_audit();

-- ---------- RLS ----------
alter table clinics enable row level security;
alter table members enable row level security;
alter table patients enable row level security;
alter table procedures enable row level security;
alter table appointments enable row level security;
alter table tooth_charts enable row level security;
alter table treatment_items enable row level security;
alter table discounts enable row level security;
alter table payments enable row level security;
alter table audit_log enable row level security;

-- clinics
-- created_by lets "insert ... returning" see the new row before the owner trigger has run.
create policy clinic_read on clinics for select using (is_member(id) or created_by = auth.uid());
create policy clinic_create on clinics for insert with check (auth.uid() is not null and created_by = auth.uid());
create policy clinic_update on clinics for update using (has_role(id, '{owner}')) with check (has_role(id, '{owner}'));

-- members: everyone in the clinic sees the team; only the owner manages it.
create policy member_read on members for select using (is_member(clinic_id));
create policy member_write on members for insert with check (has_role(clinic_id, '{owner}'));
create policy member_update on members for update using (has_role(clinic_id, '{owner}')) with check (has_role(clinic_id, '{owner}'));
create policy member_delete on members for delete using (has_role(clinic_id, '{owner}') and user_id <> auth.uid());

-- patients & appointments: whole team reads and writes; only the owner deletes a patient.
create policy patient_read on patients for select using (is_member(clinic_id));
create policy patient_insert on patients for insert with check (is_member(clinic_id));
create policy patient_update on patients for update using (is_member(clinic_id)) with check (is_member(clinic_id));
create policy patient_delete on patients for delete using (has_role(clinic_id, '{owner}'));

create policy appt_all on appointments for all using (is_member(clinic_id)) with check (is_member(clinic_id));

-- price list: team reads, owner edits.
create policy proc_read on procedures for select using (is_member(clinic_id));
create policy proc_write on procedures for all using (has_role(clinic_id, '{owner}')) with check (has_role(clinic_id, '{owner}'));

-- clinical records: doctors and owner write; reception can read (to quote and take payment).
create policy chart_read on tooth_charts for select using (is_member(clinic_id));
create policy chart_write on tooth_charts for all using (has_role(clinic_id, '{owner,doctor}')) with check (has_role(clinic_id, '{owner,doctor}'));
create policy item_read on treatment_items for select using (is_member(clinic_id));
create policy item_write on treatment_items for all using (has_role(clinic_id, '{owner,doctor}')) with check (has_role(clinic_id, '{owner,doctor}'));

-- money: anyone records a payment or discount; only the owner edits or deletes one.
create policy pay_read on payments for select using (is_member(clinic_id));
create policy pay_insert on payments for insert with check (is_member(clinic_id) and received_by = auth.uid());
create policy pay_change on payments for update using (has_role(clinic_id, '{owner}')) with check (has_role(clinic_id, '{owner}'));
create policy pay_delete on payments for delete using (has_role(clinic_id, '{owner}'));
create policy disc_read on discounts for select using (is_member(clinic_id));
create policy disc_insert on discounts for insert with check (has_role(clinic_id, '{owner,doctor}'));
create policy disc_delete on discounts for delete using (has_role(clinic_id, '{owner}'));

-- audit: owner reads; nobody writes directly (triggers are security definer).
create policy audit_read on audit_log for select using (has_role(clinic_id, '{owner}'));

-- ---------- balances ----------
-- security_invoker: the view runs with the caller's RLS, so it only ever shows their clinic.
create view patient_balances with (security_invoker = true) as
select p.clinic_id, p.id as patient_id,
  coalesce((select sum(price) from treatment_items t where t.patient_id = p.id and t.done_at is not null), 0) as done_total,
  coalesce((select sum(price) from treatment_items t where t.patient_id = p.id), 0) as plan_total,
  coalesce((select sum(amount) from discounts d where d.patient_id = p.id), 0) as discount_total,
  coalesce((select sum(amount) from payments y where y.patient_id = p.id), 0) as paid_total
from patients p;
