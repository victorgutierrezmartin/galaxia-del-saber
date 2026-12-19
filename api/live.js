import { sql, ensureSchema, currentUser, canAccess, body, wrap, fail } from './_lib.js';

// Modo amigas en directo: quién está conectada, emojis, vibraciones y duelos de preguntas.
// Funciona con consultas cada pocos segundos (no hace falta servidor de sockets).
let ready = false;
async function schema() {
  if (ready) return;
  await sql`create table if not exists presence(student_id int primary key, ts bigint not null)`;
  await sql`create table if not exists live_msgs(id serial primary key, from_sid int not null, to_sid int not null, kind text not null, data jsonb, ts bigint not null)`;
  await sql`create index if not exists live_msgs_to on live_msgs(to_sid, id)`;
  await sql`create table if not exists trades(id serial primary key, from_sid int not null, to_sid int not null, give text not null, want text not null, status text not null default 'pending', applied_from boolean not null default false, applied_to boolean not null default false, ts bigint not null)`;
  await sql`create table if not exists chat(id serial primary key, from_sid int not null, to_sid int not null, text text not null, ts bigint not null)`;
  await sql`create table if not exists game_scores(id serial primary key, student_id int not null, game text not null, score int not null, ts bigint not null)`;
  await sql`create index if not exists game_scores_g on game_scores(game, score desc)`;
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
    const trades = await sql`select * from trades where ((to_sid = ${sid} and status = 'pending') or (from_sid = ${sid} and status <> 'pending' and not applied_from) or (from_sid = ${sid} and status = 'pending')) and ts > ${now - 7 * 86400000} order by id`;
    const cs = Number(b.chatSince) || 0;
    const chat = u.role === 'student' ? (cs ? await sql`select * from chat where (to_sid = ${sid} or from_sid = ${sid}) and id > ${cs} order by id limit 100`
      : (await sql`select * from chat where to_sid = ${sid} or from_sid = ${sid} order by id desc limit 80`).reverse()) : [];
    return res.json({ now, trades, chat, friends: others.map(o => ({ id: o.id, name: o.name, online: !!o.ts && now - Number(o.ts) < 25000, seen: o.ts ? Number(o.ts) : null })), msgs, last });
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
  // Intercambio de mini bebés: uno por uno, se comprueba en el servidor que cada una tenga el suyo
  const stk = async id => { const [r] = await sql`select state->'stickers' as s from students where id = ${id}`; return (r && r.s) || {}; };
  const re = /^b\d\d-\w+$/, rare = k => Number(k.slice(1, 3)) >= 52;
  if (b.action === 'tradePropose') {
    if (u.role !== 'student') throw fail(403, 'Solo las alumnas');
    const to = Number(b.to), give = String(b.give || ''), want = String(b.want || '');
    if (!re.test(give) || !re.test(want) || to === sid) throw fail(400, 'Intercambio no válido');
    if (rare(give) !== rare(want)) throw fail(400, 'Los dorados solo se cambian por dorados');
    const [mine, hers] = [await stk(sid), await stk(to)];
    if (!mine[give] || hers[give]) throw fail(400, 'Ese bebé no lo puedes dar');
    if (!hers[want] || mine[want]) throw fail(400, 'Ese bebé no lo puedes pedir');
    const [{ n }] = await sql`select count(*)::int as n from trades where from_sid = ${sid} and status = 'pending'`;
    if (n >= 3) throw fail(429, 'Ya tienes 3 propuestas esperando respuesta');
    await sql`insert into trades(from_sid, to_sid, give, want, ts) values (${sid}, ${to}, ${give}, ${want}, ${now})`;
    return res.json({ ok: true });
  }
  if (b.action === 'tradeAnswer') {
    if (u.role !== 'student') throw fail(403, 'Solo las alumnas');
    const [t] = await sql`select * from trades where id = ${Number(b.id)} and to_sid = ${sid} and status = 'pending'`;
    if (!t) throw fail(404, 'Esa propuesta ya no está');
    if (!b.accept) { await sql`update trades set status = 'declined', applied_to = true where id = ${t.id}`; return res.json({ ok: true, status: 'declined' }); }
    const [from, me] = [await stk(t.from_sid), await stk(sid)];
    if (!from[t.give] || me[t.give] || !me[t.want] || from[t.want]) { await sql`update trades set status = 'invalid', applied_to = true where id = ${t.id}`; throw fail(409, 'Ya no se puede: alguna ya no tiene ese bebé o ya tiene el otro'); }
    await sql`update trades set status = 'accepted', applied_to = true where id = ${t.id}`;
    return res.json({ ok: true, status: 'accepted', give: t.give, want: t.want });
  }
  if (b.action === 'tradeApplied') {
    await sql`update trades set applied_from = true where id = ${Number(b.id)} and from_sid = ${sid}`;
    return res.json({ ok: true });
  }
  if (b.action === 'tradeCancel') {
    await sql`update trades set status = 'cancelled', applied_from = true, applied_to = true where id = ${Number(b.id)} and from_sid = ${sid} and status = 'pending'`;
    return res.json({ ok: true });
  }
  // Chat escrito entre las alumnas (lo puede leer el administrador)
  if (b.action === 'chatSend') {
    if (u.role !== 'student') throw fail(403, 'Solo las alumnas');
    const to = Number(b.to); let text = String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!text) throw fail(400, 'Mensaje vacío');
    const [t] = await sql`select id from students where id = ${to}`;
    if (!t || to === sid) throw fail(400, 'Destino no válido');
    const [{ n }] = await sql`select count(*)::int as n from chat where from_sid = ${sid} and ts > ${now - 60000}`;
    if (n > 20) throw fail(429, '¡Más despacio! Espera un poquito.');
    const BAD = ['tonta', 'tonto', 'idiota', 'imbecil', 'imbécil', 'estupida', 'estúpida', 'estupido', 'estúpido', 'gilipollas', 'mierda', 'puta', 'puto', 'joder', 'cabron', 'cabrón', 'subnormal'];
    for (const w of BAD) text = text.replace(new RegExp('\\b' + w + '\\b', 'gi'), '💖');
    const [r] = await sql`insert into chat(from_sid, to_sid, text, ts) values (${sid}, ${to}, ${text}, ${now}) returning *`;
    return res.json({ ok: true, msg: r });
  }
  // Juegos: guardar puntuación y clasificación
  const GAMES = ['calc', 'tildes', 'memory', 'santa'];
  if (b.action === 'score') {
    if (u.role !== 'student') return res.json({ ok: true });
    const g = String(b.game), sc = Math.max(0, Math.min(9999, Math.round(Number(b.score) || 0)));
    if (!GAMES.includes(g)) throw fail(400, 'Juego no válido');
    const [{ best }] = await sql`select coalesce(max(score), -1)::int as best from game_scores where student_id = ${sid} and game = ${g}`;
    await sql`insert into game_scores(student_id, game, score, ts) values (${sid}, ${g}, ${sc}, ${now})`;
    return res.json({ ok: true, record: sc > best, prev: best });
  }
  if (b.action === 'board') {
    const day = now - (now % 86400000);
    const rows = await sql`select g.game, s.name, g.student_id, max(g.score)::int as best, max(case when g.ts >= ${day} then g.score end)::int as today, count(*)::int as plays
      from game_scores g join students s on s.id = g.student_id group by g.game, s.name, g.student_id`;
    return res.json({ rows });
  }
  throw fail(400, 'Acción no válida');
});
