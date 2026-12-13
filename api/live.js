import { sql, ensureSchema, currentUser, canAccess, body, wrap, fail } from './_lib.js';

// Modo amigas en directo: quién está conectada, emojis, vibraciones y duelos de preguntas.
// Funciona con consultas cada pocos segundos (no hace falta servidor de sockets).
let ready = false;
async function schema() {
  if (ready) return;
  await sql`create table if not exists presence(student_id int primary key, ts bigint not null)`;
  await sql`create table if not exists live_msgs(id serial primary key, from_sid int not null, to_sid int not null, kind text not null, data jsonb, ts bigint not null)`;
  await sql`create index if not exists live_msgs_to on live_msgs(to_sid, id)`;
  ready = true;
}
const KINDS = ['emoji', 'buzz', 'invite', 'accept', 'decline', 'ans', 'quit'];

export default wrap(async (req, res) => {
  if (req.method !== 'POST') throw fail(405, 'Solo POST');
  await ensureSchema(); await schema();
  const u = await currentUser(req);
  if (!u) throw fail(401, 'No has iniciado sesión');
  const b = body(req);
  const sid = Number(b.student);
  if (!(await canAccess(u, sid))) throw fail(403, 'Sin acceso');
  const now = Date.now();

  if (b.action === 'ping') {
    if (u.role === 'student') await sql`insert into presence(student_id, ts) values (${sid}, ${now}) on conflict (student_id) do update set ts = excluded.ts`;
    const others = await sql`select s.id, s.name, p.ts from students s left join presence p on p.student_id = s.id where s.id <> ${sid} order by s.id`;
    const since = Number(b.since) || 0;
    const msgs = u.role === 'student' ? await sql`select id, from_sid, kind, data, ts from live_msgs where to_sid = ${sid} and id > ${since} and ts > ${now - 120000} order by id limit 50` : [];
    const [{ last }] = await sql`select coalesce(max(id), 0)::int as last from live_msgs`;
    if (Math.random() < 0.02) await sql`delete from live_msgs where ts < ${now - 86400000}`;
    return res.json({ now, friends: others.map(o => ({ id: o.id, name: o.name, online: !!o.ts && now - Number(o.ts) < 25000, seen: o.ts ? Number(o.ts) : null })), msgs, last });
  }
  if (b.action === 'send') {
    if (u.role !== 'student') throw fail(403, 'Solo las alumnas');
    const to = Number(b.to), kind = String(b.kind);
    if (!KINDS.includes(kind)) throw fail(400, 'Tipo no válido');
    const [t] = await sql`select id from students where id = ${to}`;
    if (!t || to === sid) throw fail(400, 'Destino no válido');
    const [{ n }] = await sql`select count(*)::int as n from live_msgs where from_sid = ${sid} and ts > ${now - 60000}`;
    if (n > 60) throw fail(429, '¡Más despacio!');
    const data = JSON.stringify(b.data || {});
    if (data.length > 60000) throw fail(413, 'Demasiado grande');
    await sql`insert into live_msgs(from_sid, to_sid, kind, data, ts) values (${sid}, ${to}, ${kind}, ${data}::jsonb, ${now})`;
    return res.json({ ok: true });
  }
  throw fail(400, 'Acción no válida');
});
