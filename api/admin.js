import { sql, ensureSchema, bcrypt, currentUser, body, wrap, fail } from './_lib.js';

const clean = s => String(s || '').trim();
const uname = s => clean(s).toLowerCase().replace(/\s+/g, '');
function checkPass(p, min = 6) { if (String(p || '').length < min) throw fail(400, `La contraseña debe tener al menos ${min} caracteres`); }
// Si no se da contraseña, la app genera una: 4 cifras para alumnas, 6 para adultos.
function genPass(digits) { let s = ''; for (let i = 0; i < digits; i++) s += Math.floor(Math.random() * 10); return s; }

export default wrap(async (req, res) => {
  await ensureSchema();
  const u = await currentUser(req);
  if (!u || u.role !== 'admin') throw fail(403, 'Solo para el administrador');
  const b = req.method === 'GET' ? { action: req.query.action } : body(req);
  const a = b.action;

  if (a === 'overview') {
    const students = await sql`select s.id, s.name, (s.state->>'xp')::int as xp, s.updated,
      (select username from users where student_id = s.id and role = 'student' limit 1) as username,
      (select count(*)::int from sessions x where x.student_id = s.id) as sesiones,
      (select max(ts) from sessions x where x.student_id = s.id) as last,
      (select count(*)::int from assign x where x.student_id = s.id) as temas,
      (select count(*)::int from exams x where x.student_id = s.id) as examenes,
      coalesce(s.state->>'pin', '') <> '' as haspin
      from students s order by s.id`;
    const usage = await sql`select s.id as student_id,
        u.last_login, u.logins,
        coalesce((select count(*) from sessions x where x.student_id = s.id and x.ts > (extract(epoch from now()) * 1000 - 7 * 864e5)), 0)::int as ses7,
        coalesce((select sum((x.data->>'n')::int) from sessions x where x.student_id = s.id and x.ts > (extract(epoch from now()) * 1000 - 7 * 864e5)), 0)::int as preg7,
        coalesce((select round(sum((x.data->>'ms')::bigint) / 60000.0) from sessions x where x.student_id = s.id and x.ts > (extract(epoch from now()) * 1000 - 7 * 864e5)), 0)::int as min7,
        coalesce((select count(*) from sessions x where x.student_id = s.id), 0)::int as sesTot,
        coalesce((select sum((x.data->>'n')::int) from sessions x where x.student_id = s.id), 0)::int as pregTot,
        coalesce((select round(sum((x.data->>'ms')::bigint) / 60000.0) from sessions x where x.student_id = s.id), 0)::int as minTot,
        coalesce((select count(distinct to_timestamp(x.ts / 1000)::date) from sessions x where x.student_id = s.id and x.ts > (extract(epoch from now()) * 1000 - 30 * 864e5)), 0)::int as dias30,
        coalesce((select sum(n) from ai_usage a where a.user_id = u.id and a.day > current_date - 30), 0)::int as ia30
      from students s left join users u on u.student_id = s.id and u.role = 'student' order by s.id`;
    const parents = await sql`select u.id, u.username, u.name, u.last_login, u.logins,
      coalesce((select sum(n) from ai_usage a where a.user_id = u.id and a.day > current_date - 30), 0)::int as ia30, coalesce(array_agg(l.student_id) filter (where l.student_id is not null), '{}') as students
      from users u left join parent_links l on l.parent_id = u.id where u.role = 'parent' group by u.id order by u.id`;
    const temas = await sql`select id, data->>'titulo' as titulo, data->>'asignatura' as asignatura, jsonb_array_length(data->'preguntas') as n from temas order by data->>'asignatura', (data->>'orden')::int nulls last, id`;
    const assign = await sql`select student_id, tema_id from assign`;
    const [ia] = await sql`select coalesce(sum(n) filter (where day = current_date), 0)::int as hoy, coalesce(sum(n) filter (where day > current_date - 30), 0)::int as mes from ai_usage`;
    return res.json({ students, parents, temas, assign, usage, ia });
  }
  if (a === 'createStudent') {
    const name = clean(b.name), username = uname(b.username);
    if (!name || !username) throw fail(400, 'Faltan nombre o usuario');
    const gen = !b.password; if (gen) b.password = genPass(4);
    checkPass(b.password, 4);
    const [ex] = await sql`select 1 from users where username = ${username}`;
    if (ex) throw fail(400, 'Ese usuario ya existe');
    const [s] = await sql`insert into students(name, state) values (${name}, null) returning id`;
    await sql`insert into users(username, pass_hash, role, name, student_id) values (${username}, ${bcrypt.hashSync(String(b.password), 10)}, 'student', ${name}, ${s.id})`;
    if (b.allTemas) {
      await sql`insert into assign(student_id, tema_id) select ${s.id}, id from temas on conflict do nothing`;
      // los exámenes son comunes: la nueva alumna recibe los mismos que ya tengan las demás
      await sql`insert into exams(student_id, id, data) select distinct on (id) ${s.id}, id, data from exams where student_id <> ${s.id} order by id, student_id on conflict do nothing`;
    }
    return res.json({ ok: true, id: s.id, generated: gen ? b.password : undefined });
  }
  if (a === 'createParent') {
    const name = clean(b.name), username = uname(b.username);
    if (!username) throw fail(400, 'Falta el usuario');
    const gen = !b.password; if (gen) b.password = genPass(6);
    checkPass(b.password);
    const [ex] = await sql`select 1 from users where username = ${username}`;
    if (ex) throw fail(400, 'Ese usuario ya existe');
    const [p] = await sql`insert into users(username, pass_hash, role, name) values (${username}, ${bcrypt.hashSync(String(b.password), 10)}, 'parent', ${name || username}) returning id`;
    for (const sid of (b.students || [])) await sql`insert into parent_links values (${p.id}, ${Number(sid)}) on conflict do nothing`;
    return res.json({ ok: true, generated: gen ? b.password : undefined });
  }
  if (a === 'linkParent') {
    await sql`delete from parent_links where parent_id = ${Number(b.parentId)}`;
    for (const sid of (b.students || [])) await sql`insert into parent_links values (${Number(b.parentId)}, ${Number(sid)}) on conflict do nothing`;
    return res.json({ ok: true });
  }
  if (a === 'setPassword') {
    const username = uname(b.username);
    const [u] = await sql`select role from users where username = ${username}`;
    if (!u) throw fail(404, 'No existe ese usuario');
    const gen = !b.password; if (gen) b.password = genPass(u.role === 'student' ? 4 : 6);
    checkPass(b.password, 4);
    const r = await sql`update users set pass_hash = ${bcrypt.hashSync(String(b.password), 10)} where username = ${username} returning id`;
    if (!r.length) throw fail(404, 'No existe ese usuario');
    return res.json({ ok: true, generated: gen ? b.password : undefined });
  }
  if (a === 'resetPin') {
    await sql`update students set state = state - 'pin', updated = now() where id = ${Number(b.studentId)} and state is not null`;
    return res.json({ ok: true });
  }
  if (a === 'renameStudent') {
    await sql`update students set name = ${clean(b.name)} where id = ${Number(b.studentId)}`;
    await sql`update students set state = jsonb_set(state, '{name}', to_jsonb(${clean(b.name)}::text)) where id = ${Number(b.studentId)} and state is not null`;
    return res.json({ ok: true });
  }
  if (a === 'deleteUser') {
    const username = uname(b.username);
    if (username === u.username) throw fail(400, 'No puedes borrarte a ti mismo');
    const [x] = await sql`delete from users where username = ${username} returning id, role, student_id`;
    if (x && x.role === 'parent') await sql`delete from parent_links where parent_id = ${x.id}`;
    if (x && x.role === 'student' && b.withData) {
      const sid = x.student_id;
      await sql`delete from sessions where student_id = ${sid}`; await sql`delete from exams where student_id = ${sid}`;
      await sql`delete from assign where student_id = ${sid}`; await sql`delete from parent_links where student_id = ${sid}`;
      await sql`delete from students where id = ${sid}`;
    }
    return res.json({ ok: true });
  }
  if (a === 'importTemas') {
    let list = Array.isArray(b.temas) ? b.temas : (b.temas && b.temas.temas) || [];
    let n = 0;
    for (const t of list) {
      if (!t || !t.id || !t.titulo || !Array.isArray(t.preguntas)) continue;
      const { id, ...data } = t;
      await sql`insert into temas(id, data) values (${String(id)}, ${JSON.stringify(data)}::jsonb) on conflict (id) do update set data = excluded.data, updated = now()`;
      n++;
    }
    if (b.assignTo && b.assignTo.length) for (const sid of b.assignTo) for (const t of list) if (t && t.id) await sql`insert into assign values (${Number(sid)}, ${String(t.id)}) on conflict do nothing`;
    return res.json({ ok: true, n });
  }
  if (a === 'deleteTema') {
    await sql`delete from assign where tema_id = ${String(b.id)}`;
    await sql`delete from temas where id = ${String(b.id)}`;
    return res.json({ ok: true });
  }
  if (a === 'setAssign') {
    const sid = Number(b.studentId);
    await sql`delete from assign where student_id = ${sid}`;
    for (const t of (b.temas || [])) await sql`insert into assign values (${sid}, ${String(t)}) on conflict do nothing`;
    return res.json({ ok: true });
  }
  const targets = async sid => sid === 'all' ? (await sql`select id from students`).map(r => r.id) : [Number(sid)];
  if (a === 'getExams') {
    const r = b.studentId === 'all'
      ? await sql`select distinct on (id) id, data from exams order by id, student_id`
      : await sql`select id, data from exams where student_id = ${Number(b.studentId)}`;
    return res.json({ exams: r.map(x => Object.assign({}, x.data, { id: x.id })) });
  }
  if (a === 'setExams') {
    for (const sid of await targets(b.studentId)) {
      if (b.replace) await sql`delete from exams where student_id = ${sid}`;
      for (const e of (b.exams || [])) {
        if (!e || !e.id) continue;
        const { id, ...data } = e;
        // se conserva lo de cada alumna (hecho, nota) y se actualiza lo común
        await sql`insert into exams(student_id, id, data) values (${sid}, ${String(id)}, ${JSON.stringify(data)}::jsonb)
                  on conflict (student_id, id) do update set data = exams.data || jsonb_build_object('titulo', excluded.data->'titulo', 'asignatura', excluded.data->'asignatura', 'nota', excluded.data->'nota', 'skills', excluded.data->'skills')
                  || case when excluded.data ? 'fecha' then jsonb_build_object('fecha', excluded.data->'fecha') else '{}'::jsonb end`;
        if (!('fecha' in data)) await sql`update exams set data = data - 'fecha' where student_id = ${sid} and id = ${String(id)} and ${!!b.clearFecha}`;
      }
    }
    return res.json({ ok: true });
  }
  if (a === 'deleteExam') {
    for (const sid of await targets(b.studentId)) await sql`delete from exams where student_id = ${sid} and id = ${String(b.id)}`;
    return res.json({ ok: true });
  }
  if (a === 'importProgress') {
    const sid = Number(b.studentId);
    const p = b.data || {};
    if (p.state) await sql`update students set state = ${JSON.stringify(p.state)}::jsonb, updated = now() where id = ${sid}`;
    for (const s of (p.sessions || [])) if (s && s.id) await sql`insert into sessions(id, student_id, ts, data) values (${String(s.id)}, ${sid}, ${Number(s.ts) || 0}, ${JSON.stringify(s)}::jsonb) on conflict (id) do nothing`;
    if (p.exams) for (const e of p.exams) { const { id, ...data } = e; await sql`insert into exams(student_id, id, data) values (${sid}, ${String(id)}, ${JSON.stringify(data)}::jsonb) on conflict (student_id, id) do update set data = excluded.data`; }
    return res.json({ ok: true });
  }
  throw fail(400, 'Acción desconocida');
});
