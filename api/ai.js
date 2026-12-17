import { sql, ensureSchema, currentUser, body, wrap, fail } from './_lib.js';

// IA en el servidor. Usa Claude si hay ANTHROPIC_API_KEY; si no, OpenAI con OPENAI_API_KEY.
// Límites para controlar el gasto:
//   AI_LIMIT_USER  (por defecto 10): llamadas por usuario y día
//   AI_LIMIT_TOTAL (por defecto 40): llamadas en total al día
//   AI_MODEL: modelo (por defecto claude-sonnet-5-5 con Claude, gpt-5-mini con OpenAI)
const LIM_USER = Number(process.env.AI_LIMIT_USER || 10);
const LIM_TOTAL = Number(process.env.AI_LIMIT_TOTAL || 40);
const MAX_PROMPT = 30000; // caracteres
let lastModel = null;

export function aiProvider() {
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic';
  if (process.env.OPENAI_API_KEY) return 'openai';
  return null;
}

async function callAnthropic(prompt, maxTokens) {
  const send = async (extra) => {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(Object.assign({ model: process.env.AI_MODEL || 'claude-sonnet-5-5', max_tokens: maxTokens, messages: [{ role: 'user', content: prompt }] }, extra)),
    });
    return { r, j: await r.json() };
  };
  // Sin razonamiento extendido: más barato y todo el presupuesto de tokens va a la respuesta
  let { r, j } = await send({ thinking: { type: 'disabled' } });
  if (!r.ok && r.status === 400) ({ r, j } = await send({}));
  if (!r.ok) { console.error(j); throw fail(502, 'Error de la IA'); }
  lastModel = j.model || null;
  const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  if (!text.trim()) { console.error('IA sin texto', j.stop_reason, (j.content || []).map(c => c.type), j.usage); throw fail(502, 'La IA no ha respondido. Prueba otra vez.'); }
  return text;
}
async function callOpenAI(prompt, maxTokens, json) {
  const payload = { model: process.env.AI_MODEL || process.env.OPENAI_MODEL || 'gpt-5-mini', messages: [{ role: 'user', content: prompt }], max_completion_tokens: maxTokens };
  if (json) payload.response_format = { type: 'json_object' };
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + process.env.OPENAI_API_KEY }, body: JSON.stringify(payload),
  });
  const j = await r.json();
  if (!r.ok) { console.error(j); throw fail(502, 'Error de la IA'); }
  return (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
}

export default wrap(async (req, res) => {
  if (req.method !== 'POST') throw fail(405, 'Método no permitido');
  await ensureSchema();
  const u = await currentUser(req);
  if (!u) throw fail(401, 'No has iniciado sesión');
  const prov = aiProvider();
  if (!prov) throw fail(503, 'IA no configurada');
  const { prompt, json } = body(req);
  if (!prompt) throw fail(400, 'Petición vacía');

  if (String(prompt).length > MAX_PROMPT) throw fail(413, 'Hay demasiados datos para el informe.');
  // Contador diario (por usuario y total)
  await sql`create table if not exists ai_usage(day date not null, user_id int not null, n int not null default 0, primary key(day, user_id))`;
  const [{ mine, total }] = await sql`select
      coalesce((select n from ai_usage where day = current_date and user_id = ${u.id}), 0) as mine,
      coalesce((select sum(n) from ai_usage where day = current_date), 0)::int as total`;
  if (u.role !== 'admin' && mine >= LIM_USER) throw fail(429, 'Por hoy ya no quedan ayudas de la IA. Mañana más.');
  if (total >= LIM_TOTAL) throw fail(429, 'Se ha llegado al límite diario de la IA. Mañana más.');
  await sql`insert into ai_usage(day, user_id, n) values (current_date, ${u.id}, 1) on conflict (day, user_id) do update set n = ai_usage.n + 1`;

  const p = String(prompt) + (json ? '\n\nResponde solo con un objeto JSON válido, sin texto antes ni después.' : '');
  const maxTokens = json ? 4000 : 1200;
  let text;
  try { text = prov === 'anthropic' ? await callAnthropic(p, maxTokens) : await callOpenAI(p, maxTokens, json); }
  catch (e) { await sql`update ai_usage set n = greatest(n - 1, 0) where day = current_date and user_id = ${u.id}`; throw e; }
  let out = text;
  if (json) { const m = text.replace(/```(json)?/g, '').match(/\{[\s\S]*\}/); try { out = JSON.parse(m ? m[0] : text); } catch { await sql`update ai_usage set n = greatest(n - 1, 0) where day = current_date and user_id = ${u.id}`; throw fail(502, 'La IA no devolvió un informe válido. Prueba otra vez.'); } }
  res.json({ out, model: lastModel });
});
