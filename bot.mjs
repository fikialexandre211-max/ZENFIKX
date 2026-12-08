// Zenfix Telegram Owner Bot — Netlify Function
// Keep all credentials in Netlify Environment Variables. Never hardcode secrets here.

const env = (name) => (process.env[name] || '').trim();
const SUPABASE_URL = env('https://yglmwqhbnwdudvnvzohz.supabase.co/rest/v1/').replace(/\/$/, '');
const SUPABASE_KEY = env('sb_secret_splPlznGtXylCs3chvK_Iw_Ax22qzy');
const BOT_TOKEN = env('9084411313:AAEvbJm5R0jcd1m2cbZz0GP9QEuiH2qt8OU');
const WEBHOOK_SECRET = env('ZenfixWebhook_2026_A7x9Kp82');
const OWNER_IDS = env('8554265045').split(',').map(x => x.trim()).filter(Boolean);

const json = (status, body = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json' },
});

async function telegram(method, payload) {
  const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await r.json();
  if (!r.ok || !data.ok) throw new Error(data.description || `Telegram ${method} failed`);
  return data.result;
}

async function db(path, options = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      'content-type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`Database error ${r.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const esc = (s) => String(s ?? '').replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const send = (chatId, text) => telegram('sendMessage', {
  chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true,
});

async function logAction(telegramId, action, details = {}) {
  await db('admin_logs', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ telegram_id: String(telegramId), action, details }),
  });
}

async function setSetting(key, value) {
  await db('site_settings?on_conflict=key', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }),
  });
}

async function getUsers(query = 'select=username,display_name,is_vvip,vvip_expires_at,is_banned&order=created_at.desc&limit=20') {
  return db(`profiles?${query}`);
}

async function handleCommand(message) {
  const chatId = message.chat?.id;
  const telegramId = String(message.from?.id || '');
  const raw = (message.text || '').trim();
  if (!chatId || !raw.startsWith('/')) return;

  if (!OWNER_IDS.includes(telegramId)) {
    await send(chatId, '⛔ Kamu tidak memiliki izin menggunakan panel Owner Zenfix.');
    return;
  }

  const [commandRaw, ...args] = raw.split(/\s+/);
  const command = commandRaw.split('@')[0].toLowerCase();
  const arg = args[0];

  try {
    switch (command) {
      case '/start':
      case '/help':
        await send(chatId,
          '<b>ZENFIX OWNER BOT</b>\n\n' +
          '<b>Website</b>\n/maintenance_on — aktifkan maintenance website\n/maintenance_off — matikan maintenance website\n/tools_on — aktifkan semua tools\n/tools_off — nonaktifkan semua tools\n/status — status website dan tools\n\n' +
          '<b>Pengguna</b>\n/users — daftar 20 pengguna\n/vviplist — daftar VVIP\n/addvvip username [hari|permanent]\n/delvvip username\n/ban username\n/unban username\n\n' +
          '<b>Tools</b>\n/toollist — daftar status tools\n/toolmaintenance tool_id on|off\n\nContoh: <code>/addvvip fikzz 30</code>'
        );
        break;

      case '/maintenance_on':
      case '/maintenance_off': {
        const enabled = command.endsWith('_on');
        await setSetting('website_maintenance', { enabled });
        await logAction(telegramId, command);
        await send(chatId, `✅ Maintenance website ${enabled ? 'DI AKTIFKAN' : 'DIMATIKAN'}.`);
        break;
      }
      case '/tools_on':
      case '/tools_off': {
        const enabled = command.endsWith('_on');
        await setSetting('tools_maintenance', { enabled });
        await logAction(telegramId, command);
        await send(chatId, `✅ Semua tools ${enabled ? 'DI AKTIFKAN' : 'DINONAKTIFKAN'}.`);
        break;
      }
      case '/status': {
        const settings = await db('site_settings?select=key,value');
        const map = Object.fromEntries(settings.map(x => [x.key, x.value]));
        const site = !!map.website_maintenance?.enabled;
        const tools = !!map.tools_maintenance?.enabled;
        await send(chatId, `<b>STATUS ZENFIX</b>\nWebsite: ${site ? '🔴 Maintenance' : '🟢 Aktif'}\nTools: ${tools ? '🔴 Maintenance' : '🟢 Aktif'}`);
        break;
      }
      case '/users': {
        const users = await getUsers();
        if (!users.length) return send(chatId, 'Belum ada pengguna tersimpan di database.');
        const lines = users.map((u, i) => `${i + 1}. <b>${esc(u.username || '(tanpa username)')}</b> — ${u.is_vvip ? 'VVIP' : 'Reguler'} — ${u.is_banned ? 'BANNED' : 'Aktif'}`);
        await send(chatId, `<b>DAFTAR PENGGUNA (maks. 20)</b>\n${lines.join('\n')}`);
        break;
      }
      case '/vviplist': {
        const users = await getUsers('select=username,vvip_expires_at&is_vvip=eq.true&order=created_at.desc&limit=50');
        if (!users.length) return send(chatId, 'Belum ada pengguna VVIP.');
        await send(chatId, '<b>DAFTAR VVIP</b>\n' + users.map((u, i) => `${i + 1}. ${esc(u.username)} — ${u.vvip_expires_at ? esc(u.vvip_expires_at) : 'Permanen'}`).join('\n'));
        break;
      }
      case '/addvvip': {
        const username = arg;
        const duration = args[1] || 'permanent';
        if (!username) return send(chatId, 'Format: <code>/addvvip username [jumlah_hari|permanent]</code>');
        const expires = duration.toLowerCase() === 'permanent' ? null : new Date(Date.now() + Math.max(1, Number(duration)) * 86400000).toISOString();
        if (duration.toLowerCase() !== 'permanent' && (!Number.isFinite(Number(duration)) || Number(duration) < 1)) return send(chatId, 'Jumlah hari harus angka minimal 1 atau gunakan permanent.');
        const rows = await db(`profiles?username=eq.${encodeURIComponent(username)}`, {
          method: 'PATCH', headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ is_vvip: true, vvip_expires_at: expires }),
        });
        if (!rows.length) return send(chatId, `Pengguna <b>${esc(username)}</b> tidak ditemukan. Pastikan akun sudah terdaftar di database.`);
        await logAction(telegramId, 'addvvip', { username, expires });
        await send(chatId, `✅ ${esc(username)} sekarang VVIP ${expires ? `sampai ${esc(expires)}` : 'permanen'}.`);
        break;
      }
      case '/delvvip': {
        if (!arg) return send(chatId, 'Format: <code>/delvvip username</code>');
        const rows = await db(`profiles?username=eq.${encodeURIComponent(arg)}`, {
          method: 'PATCH', headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ is_vvip: false, vvip_expires_at: null }),
        });
        await logAction(telegramId, 'delvvip', { username: arg });
        await send(chatId, rows.length ? `✅ VVIP ${esc(arg)} dihapus.` : `Pengguna ${esc(arg)} tidak ditemukan.`);
        break;
      }
      case '/ban':
      case '/unban': {
        if (!arg) return send(chatId, `Format: <code>${command} username</code>`);
        const banned = command === '/ban';
        const rows = await db(`profiles?username=eq.${encodeURIComponent(arg)}`, {
          method: 'PATCH', headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ is_banned: banned }),
        });
        await logAction(telegramId, command.slice(1), { username: arg });
        await send(chatId, rows.length ? `✅ ${esc(arg)} ${banned ? 'dibanned' : 'di-unban'}.` : `Pengguna ${esc(arg)} tidak ditemukan.`);
        break;
      }
      case '/toollist': {
        const tools = await db('tool_status?select=tool_id,enabled,maintenance_message&order=tool_id.asc');
        if (!tools.length) return send(chatId, 'Belum ada tools yang didaftarkan di tabel tool_status.');
        await send(chatId, '<b>STATUS TOOLS</b>\n' + tools.map(t => `${esc(t.tool_id)}: ${t.enabled ? '🟢 Aktif' : '🔴 Nonaktif'}`).join('\n'));
        break;
      }
      case '/toolmaintenance': {
        const toolId = arg;
        const state = (args[1] || '').toLowerCase();
        if (!toolId || !['on', 'off'].includes(state)) return send(chatId, 'Format: <code>/toolmaintenance tool_id on|off</code>');
        const enabled = state === 'on';
        await db('tool_status?on_conflict=tool_id', {
          method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ tool_id: toolId, enabled, updated_at: new Date().toISOString() }),
        });
        await logAction(telegramId, 'toolmaintenance', { tool_id: toolId, enabled });
        await send(chatId, `✅ Tool ${esc(toolId)} sekarang ${enabled ? 'aktif' : 'maintenance'}.`);
        break;
      }
      default:
        await send(chatId, 'Perintah tidak dikenal. Ketik /help untuk melihat daftar perintah.');
    }
  } catch (error) {
    console.error('Zenfix bot error:', error);
    await send(chatId, '⚠️ Perintah gagal diproses. Periksa konfigurasi Netlify dan tabel database, lalu coba lagi.');
  }
}

export default async (request) => {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed' });
  if (!SUPABASE_URL || !SUPABASE_KEY || !BOT_TOKEN || !WEBHOOK_SECRET || OWNER_IDS.length === 0) {
    console.error('Missing required environment variables');
    return json(500, { error: 'Bot environment is not configured' });
  }
  if (request.headers.get('x-telegram-bot-api-secret-token') !== WEBHOOK_SECRET) {
    return json(401, { error: 'Unauthorized' });
  }
  try {
    const update = await request.json();
    if (update.message) await handleCommand(update.message);
    return json(200, { ok: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return json(200, { ok: true });
  }
};
