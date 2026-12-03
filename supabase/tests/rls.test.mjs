// Checks that one clinic can never read or change another clinic's data,
// and that roles inside a clinic get only the access they should.
// Runs the real migration in an in-memory Postgres (PGlite) with a stub of
// Supabase's auth schema. Run: npm run test:rls
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';

const dir = new URL('../migrations/', import.meta.url);
const migrations = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
  .map((f) => readFileSync(new URL(f, dir), 'utf8'));

const SARA = '00000000-0000-0000-0000-00000000000a'; // owner, clinic A
const KARIM = '00000000-0000-0000-0000-00000000000b'; // doctor, clinic A
const NOUR = '00000000-0000-0000-0000-00000000000c'; // reception, clinic A
const OMAR = '00000000-0000-0000-0000-00000000000d'; // owner, clinic B

async function setup() {
  const db = new PGlite();
  await db.exec(`
    create role authenticated nologin;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated;
  `);
  for (const sql of migrations) await db.exec(sql);
  await db.exec(`
    grant usage on schema public to authenticated;
    grant select, insert, update, delete on all tables in schema public to authenticated;
    grant usage on all sequences in schema public to authenticated;
  `);
  return db;
}

// Run queries as a signed-in user, inside a transaction so the role resets.
async function as(db, uid, fn) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role authenticated; select set_config('request.jwt.claim.sub', '${uid}', true);`);
    return fn(tx);
  });
}
const rows = async (tx, sql, params) => (await tx.query(sql, params)).rows;
async function fails(promise) {
  try { await promise; } catch { return true; }
  return false;
}

test('clinic isolation and roles', async (t) => {
  const db = await setup();

  // Two owners create two clinics.
  const [{ id: A }] = await as(db, SARA, (tx) => rows(tx, `insert into clinics (name) values ('A') returning id`));
  const [{ id: B }] = await as(db, OMAR, (tx) => rows(tx, `insert into clinics (name) values ('B') returning id`));

  // Sara adds Karim (doctor) and Nour (reception).
  await as(db, SARA, (tx) => tx.query(
    `insert into members (clinic_id, user_id, role, display_name) values ($1,$2,'doctor','Karim'), ($1,$3,'reception','Nour')`,
    [A, KARIM, NOUR]));

  const [pa] = await as(db, NOUR, (tx) => rows(tx,
    `insert into patients (clinic_id, full_name) values ($1, 'Ahmed') returning id, file_no`, [A]));
  const [pb] = await as(db, OMAR, (tx) => rows(tx,
    `insert into patients (clinic_id, full_name) values ($1, 'Mona') returning id, file_no`, [B]));

  await t.test('file numbers start at 1001 per clinic', () => {
    assert.equal(pa.file_no, 1001);
    assert.equal(pb.file_no, 1001);
  });

  await t.test('owner becomes a member automatically', async () => {
    const m = await as(db, SARA, (tx) => rows(tx, `select role from members where clinic_id=$1 and user_id=$2`, [A, SARA]));
    assert.equal(m[0].role, 'owner');
  });

  await t.test('a clinic sees only its own clinic, patients and members', async () => {
    const c = await as(db, OMAR, (tx) => rows(tx, `select id from clinics`));
    assert.deepEqual(c.map((r) => r.id), [B]);
    const p = await as(db, OMAR, (tx) => rows(tx, `select full_name from patients`));
    assert.deepEqual(p.map((r) => r.full_name), ['Mona']);
    const m = await as(db, OMAR, (tx) => rows(tx, `select user_id from members`));
    assert.deepEqual(m.map((r) => r.user_id), [OMAR]);
  });

  await t.test('a clinic cannot write into another clinic', async () => {
    assert.ok(await fails(as(db, OMAR, (tx) => tx.query(
      `insert into patients (clinic_id, full_name) values ($1,'x')`, [A]))));
    assert.ok(await fails(as(db, OMAR, (tx) => tx.query(
      `insert into members (clinic_id, user_id, role, display_name) values ($1,$2,'owner','x')`, [A, OMAR]))));
    const upd = await as(db, OMAR, (tx) => tx.query(`update patients set full_name='hacked' where id=$1`, [pa.id]));
    assert.equal(upd.affectedRows, 0);
    const del = await as(db, OMAR, (tx) => tx.query(`delete from patients where id=$1`, [pa.id]));
    assert.equal(del.affectedRows, 0);
  });

  await t.test('rows cannot point at another clinic\'s patient', async () => {
    // Omar uses his own clinic_id but Sara's patient id: the composite foreign key rejects it.
    assert.ok(await fails(as(db, OMAR, (tx) => tx.query(
      `insert into payments (clinic_id, patient_id, amount) values ($1,$2,100)`, [B, pa.id]))));
  });

  await t.test('signed-out users see nothing', async () => {
    const r = await db.transaction(async (tx) => {
      await tx.exec(`set local role authenticated`);
      return rows(tx, `select id from patients`);
    });
    assert.equal(r.length, 0);
  });

  await t.test('reception reads the chart but cannot change it', async () => {
    assert.ok(await fails(as(db, NOUR, (tx) => tx.query(
      `insert into tooth_charts (clinic_id, patient_id, tooth, state) values ($1,$2,16,'caries')`, [A, pa.id]))));
    await as(db, KARIM, (tx) => tx.query(
      `insert into tooth_charts (clinic_id, patient_id, tooth, state) values ($1,$2,16,'caries')`, [A, pa.id]));
    const r = await as(db, NOUR, (tx) => rows(tx, `select state from tooth_charts where patient_id=$1`, [pa.id]));
    assert.equal(r[0].state, 'caries');
  });

  await t.test('invalid tooth numbers are rejected', async () => {
    assert.ok(await fails(as(db, KARIM, (tx) => tx.query(
      `insert into tooth_charts (clinic_id, patient_id, tooth, state) values ($1,$2,19,'caries')`, [A, pa.id]))));
  });

  await t.test('reception records payments but cannot edit or delete them', async () => {
    const [pay] = await as(db, NOUR, (tx) => rows(tx,
      `insert into payments (clinic_id, patient_id, amount, method) values ($1,$2,500,'cash') returning id`, [A, pa.id]));
    const u = await as(db, NOUR, (tx) => tx.query(`update payments set amount=1 where id=$1`, [pay.id]));
    assert.equal(u.affectedRows, 0);
    const d = await as(db, NOUR, (tx) => tx.query(`delete from payments where id=$1`, [pay.id]));
    assert.equal(d.affectedRows, 0);
    const u2 = await as(db, SARA, (tx) => tx.query(`update payments set amount=600 where id=$1`, [pay.id]));
    assert.equal(u2.affectedRows, 1);
  });

  await t.test('balances add up and stay inside the clinic', async () => {
    await as(db, KARIM, (tx) => tx.query(
      `insert into treatment_items (clinic_id, patient_id, name, tooth, price, done_at) values
       ($1,$2,'RCT',16,2500,now()), ($1,$2,'Crown',16,6000,null)`, [A, pa.id]));
    await as(db, KARIM, (tx) => tx.query(
      `insert into discounts (clinic_id, patient_id, amount) values ($1,$2,100)`, [A, pa.id]));
    const [b] = await as(db, SARA, (tx) => rows(tx, `select * from patient_balances where patient_id=$1`, [pa.id]));
    assert.equal(Number(b.done_total), 2500);
    assert.equal(Number(b.plan_total), 8500);
    assert.equal(Number(b.discount_total), 100);
    assert.equal(Number(b.paid_total), 600);
    const other = await as(db, OMAR, (tx) => rows(tx, `select * from patient_balances`));
    assert.deepEqual(other.map((r) => r.patient_id), [pb.id]);
  });

  await t.test('only the owner reads the audit log, and it records changes', async () => {
    const owner = await as(db, SARA, (tx) => rows(tx, `select table_name, action from audit_log`));
    assert.ok(owner.some((r) => r.table_name === 'patients' && r.action === 'insert'));
    assert.ok(owner.some((r) => r.table_name === 'payments' && r.action === 'update'));
    const doc = await as(db, KARIM, (tx) => rows(tx, `select id from audit_log`));
    assert.equal(doc.length, 0);
    const otherClinic = await as(db, OMAR, (tx) => rows(tx, `select clinic_id from audit_log`));
    assert.ok(otherClinic.every((r) => r.clinic_id === B));
  });

  await t.test('owner cannot remove themselves; non-owners cannot manage the team', async () => {
    const d = await as(db, SARA, (tx) => tx.query(`delete from members where clinic_id=$1 and user_id=$2`, [A, SARA]));
    assert.equal(d.affectedRows, 0);
    assert.ok(await fails(as(db, KARIM, (tx) => tx.query(
      `insert into members (clinic_id, user_id, role, display_name) values ($1,$2,'doctor','x')`, [A, OMAR]))));
    const promote = await as(db, KARIM, (tx) => tx.query(`update members set role='owner' where user_id=$1`, [KARIM]));
    assert.equal(promote.affectedRows, 0);
  });
});
