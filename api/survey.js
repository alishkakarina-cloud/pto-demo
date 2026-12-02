// Приём анкеты клиента: сохраняет ответы, выдаёт ссылки для загрузки файлов,
// по завершении шлёт Алишеру сводку в Telegram.
import { createClient } from '@supabase/supabase-js';

const BUCKET = 'pto-survey';
const MAX_FILES = 80;
const MAX_SIZE = 50 * 1024 * 1024;

const db = () => createClient(process.env.SURVEY_SUPABASE_URL, process.env.SURVEY_SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const safeName = (n) => String(n).normalize('NFKD').replace(/[^\w.\-]+/g, '_').slice(-120) || 'file';

async function tg(text) {
  const token = process.env.SURVEY_TG_TOKEN;
  const chat = process.env.SURVEY_TG_CHAT_ID;
  if (!token || !chat) return;
  // Telegram режет сообщения длиннее 4096 символов
  const parts = [];
  let cur = '';
  for (const line of text.split('\n')) {
    if ((cur + line).length > 3800) { parts.push(cur); cur = ''; }
    cur += line + '\n';
  }
  if (cur.trim()) parts.push(cur);
  for (const p of parts) {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: p, parse_mode: 'HTML', disable_web_page_preview: true }),
    });
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const sb = db();

  try {
    if (body.action === 'start') {
      const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};
      const files = Array.isArray(body.files) ? body.files : [];
      if (JSON.stringify(answers).length > 100_000) return res.status(400).json({ error: 'Слишком длинные ответы' });
      if (files.length > MAX_FILES) return res.status(400).json({ error: `Не больше ${MAX_FILES} файлов` });
      if (files.some((f) => !(f.size > 0) || f.size > MAX_SIZE)) return res.status(400).json({ error: 'Файл больше 50 МБ' });

      const { data: row, error } = await sb.from('pto_survey').insert({
        company: String(answers.company || '').slice(0, 200),
        contact_name: String(answers.contact_name || '').slice(0, 200),
        contact_phone: String(answers.contact_phone || '').slice(0, 60),
        answers,
      }).select('id').single();
      if (error) throw error;

      const uploads = [];
      const meta = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const cat = safeName(f.category || 'other');
        const path = `${row.id}/${cat}/${String(i).padStart(2, '0')}_${safeName(f.name)}`;
        const { data, error: e } = await sb.storage.from(BUCKET).createSignedUploadUrl(path);
        if (e) throw e;
        uploads.push({ path, signedUrl: data.signedUrl });
        meta.push({ path, name: String(f.name).slice(0, 200), size: f.size, category: f.category, label: f.label });
      }
      await sb.from('pto_survey').update({ files: meta }).eq('id', row.id);
      return res.status(200).json({ id: row.id, uploads });
    }

    if (body.action === 'finish') {
      const { data: row, error } = await sb.from('pto_survey').select('*').eq('id', body.id).single();
      if (error || !row) return res.status(404).json({ error: 'not found' });
      if (row.completed_at) return res.status(200).json({ ok: true });
      await sb.from('pto_survey').update({ completed_at: new Date().toISOString() }).eq('id', row.id);

      const sections = Array.isArray(body.summary) ? body.summary : [];
      const lines = [`📋 <b>Новая анкета ПТО</b>${row.answers?.company ? ' — ' + esc(row.answers.company) : ''}`, ''];
      for (const s of sections) {
        lines.push(`<b>${esc(s.title)}</b>`);
        for (const [k, v] of s.items || []) if (String(v).trim()) lines.push(`• ${esc(k)}: ${esc(v)}`);
        lines.push('');
      }
      if (row.files?.length) {
        lines.push(`<b>Файлы (${row.files.length}), ссылки действуют 7 дней:</b>`);
        for (const f of row.files) {
          const { data } = await sb.storage.from(BUCKET).createSignedUrl(f.path, 7 * 24 * 3600);
          lines.push(`• ${esc(f.label || f.category)}: ${data?.signedUrl ? `<a href="${esc(data.signedUrl)}">${esc(f.name)}</a>` : esc(f.name)}`);
        }
      }
      await tg(lines.join('\n'));
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'action' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Ошибка сервера, попробуйте ещё раз' });
  }
}
