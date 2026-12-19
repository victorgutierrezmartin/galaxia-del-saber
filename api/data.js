import { sql, ensureSchema, currentUser, canAccess, body, wrap, fail } from './_lib.js';

export default wrap(async (req, res) => {
  await ensureSchema();
  const u = await currentUser(req);
  if (!u) throw fail(401, 'No has iniciado sesión');
  const sid = Number(req.query.student);
  if (!(await canAccess(u, sid))) throw fail(403, 'Sin acceso a esta alumna');
  const what = req.query.what;
  const m = req.method;

  if (m === 'GET' && what === 'all') {
    const [st] = await sql`select name, state from students where id = ${sid}`;
    const temas = await sql`select t.id, t.data from temas t join assign a on a.tema_id = t.id where a.student_id = ${sid}`;
    const exams = await sql`select id, data from exams where student_id = ${sid}`;
    return res.json({
      name: st ? st.name : '',
      state: st ? st.state : null,
      temas: temas.map(r => Object.assign({}, r.data, { id: r.id })),
      exams: exams.map(r => Object.assign({}, r.data, { id: r.id })),
    });
  }
  // Álbumes de las demás niñas (solo nombre y cromos) para comparar colecciones
  if (what === 'friends' && m === 'GET') {
    const r = await sql`select id, name, state->'stickers' as stickers, state->'tree' as tree from students where id <> ${sid} order by id`;
    return res.json({ friends: r.map(x => ({ id: x.id, name: x.name, stickers: Object.fromEntries(Object.entries(x.stickers || {}).filter(([k]) => /^b\d\d-\w+$/.test(k))), tree: Array.isArray(x.tree) ? x.tree.filter(k => /^b\d\d-\w+$/.test(String(k))).slice(0, 12) : [] })) });
  }
  if (what === 'state' && m === 'PUT') {
    const s = body(req).state;
    if (!s || typeof s !== 'object') throw fail(400, 'Estado vacío');
    await sql`update students set state = ${JSON.stringify(s)}::jsonb, updated = now() where id = ${sid}`;
    return res.json({ ok: true });
  }
  if (what === 'sessions' && m === 'GET') {
    const r = await sql`select data from sessions where student_id = ${sid} order by ts desc limit 1000`;
    return res.json({ sessions: r.map(x => x.data) });
  }
  if (what === 'session' && m === 'POST') {
    const s = body(req).session;
    if (!s || !s.id) throw fail(400, 'Sesión vacía');
    await sql`insert into sessions(id, student_id, ts, data) values (${String(s.id)}, ${sid}, ${Number(s.ts) || Date.now()}, ${JSON.stringify(s)}::jsonb)
              on conflict (id) do update set data = excluded.data, ts = excluded.ts`;
    return res.json({ ok: true });
  }
  if (what === 'sessions' && m === 'DELETE') {
    await sql`delete from sessions where student_id = ${sid}`;
    return res.json({ ok: true });
  }
  if (what === 'exam' && m === 'PUT') {
    const e = body(req).exam;
    if (!e || !e.id) throw fail(400, 'Examen vacío');
    const { id, ...data } = e;
    await sql`insert into exams(student_id, id, data) values (${sid}, ${String(id)}, ${JSON.stringify(data)}::jsonb)
              on conflict (student_id, id) do update set data = excluded.data`;
    return res.json({ ok: true });
  }
  throw fail(400, 'Petición no válida');
});
