import { sql, ensureSchema, bcrypt, setSession, clearSession, currentUser, studentsOf, body, wrap, fail } from './_lib.js';

// Intentos fallidos por usuario (en memoria; frena adivinar contraseñas)
const tries = new Map();

export default wrap(async (req, res) => {
  await ensureSchema();
  if (req.method === 'GET') {
    const u = await currentUser(req);
    if (!u) return res.json({ user: null });
    return res.json({ user: { id: u.id, username: u.username, role: u.role, name: u.name }, students: await studentsOf(u), ai: !!(process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY) });
  }
  const b = body(req);
  if (b.action === 'logout') { clearSession(res); return res.json({ ok: true }); }
  if (b.action !== 'login') throw fail(400, 'Acción desconocida');
  const username = String(b.username || '').trim().toLowerCase();
  const password = String(b.password || '');
  if (!username || !password) throw fail(400, 'Faltan datos');
  const t = tries.get(username) || { n: 0, until: 0 };
  if (t.until > Date.now()) throw fail(429, 'Demasiados intentos. Espera un minuto.');
  let [u] = await sql`select * from users where username = ${username}`;
  // Primer arranque: el superadmin se crea con las variables ADMIN_USER y ADMIN_PASSWORD
  if (!u && process.env.ADMIN_USER && username === process.env.ADMIN_USER.toLowerCase() && password === process.env.ADMIN_PASSWORD) {
    [u] = await sql`insert into users(username, pass_hash, role, name) values (${username}, ${bcrypt.hashSync(password, 10)}, 'admin', 'Administrador') returning *`;
  }
  if (!u || !bcrypt.compareSync(password, u.pass_hash)) {
    t.n++; if (t.n >= 5) { t.until = Date.now() + 60000; t.n = 0; } tries.set(username, t);
    throw fail(401, 'Usuario o contraseña incorrectos');
  }
  tries.delete(username);
  await sql`update users set last_login = now(), logins = logins + 1 where id = ${u.id}`;
  setSession(res, u);
  res.json({ ok: true });
});
