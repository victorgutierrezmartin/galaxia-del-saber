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

  if (a === 'chatLog') {
    await sql`create table if not exists chat(id serial primary key, from_sid int not null, to_sid int not null, text text not null, ts bigint not null)`;
    const rows = await sql`select c.*, f.name as from_name, t.name as to_name from chat c join students f on f.id = c.from_sid join students t on t.id = c.to_sid order by c.id desc limit 300`;
    return res.json({ rows });
  }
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
  if (a === 'temaFromPhoto') {
    if (!process.env.ANTHROPIC_API_KEY) throw fail(400, 'Falta la clave ANTHROPIC_API_KEY en Vercel');
    const imgs = (Array.isArray(b.images) ? b.images : []).slice(0, 4).map(d => String(d).replace(/^data:image\/\w+;base64,/, ''));
    if (!imgs.length) throw fail(400, 'No hay fotos');
    const asig = String(b.asignatura || '').slice(0, 40) || 'Otra';
    const titulo = String(b.titulo || '').slice(0, 80);
    const en = /ingl|science/i.test(asig);
    const prompt = `Eres maestra de 4.º de Primaria en España. Las fotos son una ficha o páginas del libro de una alumna (asignatura: ${asig}). Crea un tema de repaso para una app con preguntas SOLO sobre lo que aparece en las fotos: no añadas datos, nombres, fechas ni ejercicios que no salgan ahí. Si un dato no se lee bien, no lo uses.
${en ? 'La asignatura se da en inglés: escribe las preguntas en inglés sencillo (nivel 4.º), con la explicación "x" en español.' : 'Escribe en español.'}
Haz entre 12 y 25 preguntas variadas, de lo más importante a lo menos. Tipos permitidos y formato EXACTO de cada uno:
- {"tipo":"mc","p":"pregunta","o":["opción correcta","otra","otra"],"r":"opción correcta","x":"explicación breve"}  (3 o 4 opciones, "r" igual a una de "o")
- {"tipo":"vf","p":"afirmación","r":"V" o "F","x":"..."}
- {"tipo":"num","p":"pregunta cuya respuesta es un número","r":123,"x":"..."}
- {"tipo":"texto","p":"pregunta de respuesta corta (1-3 palabras)","r":"respuesta","x":"..."}
- {"tipo":"relacionar","p":"Relaciona:","pares":[["a","b"],["c","d"],["e","f"]],"x":""}
- {"tipo":"huecos","p":"Completa:","texto":"Frase con [palabra] entre corchetes.","banco":["distractor"],"escribir":false,"x":"..."}
- {"tipo":"ordenar","p":"Ordena:","items":["primero","segundo","tercero"],"x":"..."}  (items en el orden correcto)
- {"tipo":"clasificar","p":"Clasifica:","grupos":{"Grupo A":["x","y"],"Grupo B":["z","w"]},"x":"..."}
Puedes usar <b>negrita</b> en "p" y "x". Nada de imágenes.
Añade también entre 8 y 16 "tarjetas" de estudio (tipo flashcard) con lo esencial: {"f":"pregunta o concepto corto","b":"respuesta breve, puede llevar <b>negrita</b> y <br>"}.
Responde SOLO con un objeto JSON: {"titulo":"${titulo ? titulo.replace(/"/g, "'") : 'título corto del tema'}","resumen":"2-4 frases con lo esencial para estudiar, con <b>negritas</b>","tarjetas":[...],"preguntas":[...]}`;
    const send = async (extra) => {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify(Object.assign({ model: process.env.AI_VISION_MODEL || process.env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: 8000,
          messages: [{ role: 'user', content: [...imgs.map(d => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: d } })), { type: 'text', text: prompt }] }] }, extra)) });
      return { r, j: await r.json() };
    };
    let { r, j } = await send({ thinking: { type: 'disabled' } });
    if (!r.ok && r.status === 400) ({ r, j } = await send({}));
    if (!r.ok) { console.error(j); throw fail(502, 'La IA no ha podido leer las fotos'); }
    const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('').replace(/```(json)?/g, '');
    const m = text.match(/\{[\s\S]*\}/); let t;
    try { t = JSON.parse(m ? m[0] : text); } catch { throw fail(502, 'La IA no ha devuelto un tema válido. Prueba otra vez o con fotos más nítidas.'); }
    const OK = ['mc', 'vf', 'num', 'texto', 'relacionar', 'huecos', 'ordenar', 'clasificar'];
    const qs = (t.preguntas || []).filter(q => q && OK.includes(q.tipo) && (q.p || q.texto)).filter(q => q.tipo !== 'mc' || (Array.isArray(q.o) && q.o.includes(q.r))).map((q, i) => Object.assign({}, q, { id: 'p' + (i + 1) }));
    if (!qs.length) throw fail(502, 'No he sacado preguntas de las fotos. Prueba con fotos más nítidas.');
    const [col] = await sql`select data->>'color' as c from temas where data->>'asignatura' = ${asig} limit 1`;
    const slug = (asig + '-' + (t.titulo || titulo || 'ficha')).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    return res.json({ tema: { id: slug + '-' + Date.now().toString(36), asignatura: asig, color: (col && col.c) || '#7b5cff', idioma: en ? 'en' : undefined, curso: '4.º', fuente: 'Foto de ficha', titulo: String(t.titulo || titulo || 'Ficha'), resumen: String(t.resumen || ''), tarjetas: (Array.isArray(t.tarjetas) ? t.tarjetas : []).filter(c => c && c.f && c.b).slice(0, 20), creado: Date.now(), preguntas: qs } });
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
