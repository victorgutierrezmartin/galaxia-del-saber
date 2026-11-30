import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

const URL = process.env.DATABASE_URL || process.env.POSTGRES_URL;
export const sql = URL ? neon(URL) : null;
export { bcrypt };

let ready = null;
export function ensureSchema() {
  if (!sql) throw Object.assign(new Error('Falta DATABASE_URL'), { status: 500 });
  if (!ready) ready = (async () => {
    await sql`create table if not exists users(
      id serial primary key, username text unique not null, pass_hash text not null,
      role text not null check (role in ('admin','parent','student')), name text,
      student_id int, created timestamptz default now())`;
    await sql`create table if not exists students(
      id serial primary key, name text not null, state jsonb, updated timestamptz default now())`;
    await sql`create table if not exists parent_links(parent_id int not null, student_id int not null, primary key(parent_id, student_id))`;
    await sql`create table if not exists temas(id text primary key, data jsonb not null, updated timestamptz default now())`;
    await sql`create table if not exists assign(student_id int not null, tema_id text not null, primary key(student_id, tema_id))`;
    await sql`create table if not exists exams(student_id int not null, id text not null, data jsonb not null, primary key(student_id, id))`;
    await sql`create table if not exists sessions(id text primary key, student_id int not null, ts bigint, data jsonb not null)`;
    await sql`create index if not exists sessions_student on sessions(student_id, ts desc)`;
    await sql`alter table users add column if not exists last_login timestamptz`;
    await sql`alter table users add column if not exists logins int not null default 0`;
    await sql`create table if not exists ai_usage(day date not null, user_id int not null, n int not null default 0, primary key(day, user_id))`;
  })().catch(e => { ready = null; throw e; });
  return ready;
}

/* ---- sesión firmada en cookie ---- */
const SECRET = process.env.SESSION_SECRET || '';
const b64 = s => Buffer.from(s).toString('base64url');
function sign(payload) {
  const body = b64(JSON.stringify(payload));
  const mac = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return body + '.' + mac;
}
function verify(tok) {
  if (!tok || !SECRET) return null;
  const [body, mac] = tok.split('.');
  if (!body || !mac) return null;
  const good = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (good.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(mac))) return null;
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() ? p : null; } catch { return null; }
}
const DAYS = 365;
export function setSession(res, user) {
  if (!SECRET) throw Object.assign(new Error('Falta SESSION_SECRET'), { status: 500 });
  const tok = sign({ uid: user.id, role: user.role, exp: Date.now() + DAYS * 864e5 });
  res.setHeader('Set-Cookie', `gs=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DAYS * 86400}`);
}
export function clearSession(res) {
  res.setHeader('Set-Cookie', 'gs=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
}
function cookie(req, name) {
  const m = (req.headers.cookie || '').match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? m[1] : null;
}
export async function currentUser(req) {
  const p = verify(cookie(req, 'gs'));
  if (!p) return null;
  await ensureSchema();
  const [u] = await sql`select id, username, role, name, student_id from users where id = ${p.uid}`;
  return u || null;
}
export async function studentsOf(u) {
  if (u.role === 'admin') return sql`select id, name from students order by id`;
  if (u.role === 'parent') return sql`select s.id, s.name from students s join parent_links l on l.student_id = s.id where l.parent_id = ${u.id} order by s.id`;
  return sql`select id, name from students where id = ${u.student_id}`;
}
export async function canAccess(u, sid) {
  sid = Number(sid);
  if (!u || !sid) return false;
  if (u.role === 'admin') return true;
  if (u.role === 'student') return u.student_id === sid;
  const r = await sql`select 1 from parent_links where parent_id = ${u.id} and student_id = ${sid}`;
  return r.length > 0;
}
export function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}
export function wrap(fn) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try { await fn(req, res); }
    catch (e) { console.error(e); res.status(e.status || 500).json({ error: e.message || 'error' }); }
  };
}
export const fail = (status, msg) => Object.assign(new Error(msg), { status });
