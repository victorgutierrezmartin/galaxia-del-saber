import { currentUser, body, wrap, fail } from './_lib.js';

// La clave de OpenAI solo vive aquí, en el servidor (variable OPENAI_API_KEY).
export default wrap(async (req, res) => {
  if (req.method !== 'POST') throw fail(405, 'Método no permitido');
  const u = await currentUser(req);
  if (!u) throw fail(401, 'No has iniciado sesión');
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw fail(503, 'IA no configurada');
  const { prompt, json } = body(req);
  if (!prompt || String(prompt).length > 60000) throw fail(400, 'Petición no válida');
  const payload = {
    model: process.env.OPENAI_MODEL || 'gpt-5-mini',
    messages: [{ role: 'user', content: String(prompt) + (json ? '\n\nResponde solo con un objeto JSON válido.' : '') }],
    max_completion_tokens: 4000,
  };
  if (json) payload.response_format = { type: 'json_object' };
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(payload),
  });
  const j = await r.json();
  if (!r.ok) { console.error(j); throw fail(502, 'Error de la IA'); }
  const text = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
  let out = text;
  if (json) { try { out = JSON.parse(text); } catch { const m = text.match(/\{[\s\S]*\}/); out = m ? JSON.parse(m[0]) : {}; } }
  res.json({ out });
});
