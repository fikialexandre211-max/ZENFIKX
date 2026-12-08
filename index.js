/**
 * ============================================
 * ZENFIX CONTROL PANEL BOT & WEB SERVER
 * Zero-Dependency (No npm install needed)
 * ============================================
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

// ============ CONFIG ============
const BOT_TOKEN = '9084411313:AAEvbJm5R0jcd1m2cbZz0GP9QEuiH2qt8OU';
const OWNER_ID = 8554265045;
const LOGO_URL = 'https://files.catbox.moe/4sjsi9.png';
const PORT = process.env.PORT || 3000;
const API_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

// ============ DATABASE ============
const DB_FILE = path.join(__dirname, 'database.json');
let db = {
  maintenance: { website: false, tools: false, message: 'Website sedang diperbaiki. Mohon tunggu ya!' },
  users: [],
  vvip: [],
  tools: [],
  announcement: 'Selamat datang di Zenfix All Tools!'
};

// Load Database
if (fs.existsSync(DB_FILE)) {
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    db = { ...db, ...JSON.parse(data) };
  } catch (e) { console.log('Gagal load DB, pakai default.'); }
}

// Save Database
function saveDB() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// ============ WEB SERVER (API untuk index.html) ============
const server = http.createServer((req, res) => {
  // CORS Headers agar bisa diakses dari frontend
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') { res.writeHead(200); res.end(); return; }

  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  // 1. API: Cek Status Maintenance
  if (pathname === '/api/status') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      maintenance: db.maintenance, 
      announcement: db.announcement 
    }));
    return;
  }

  // 2. API: Verifikasi VVIP (Dipakai saat login di web)
  if (pathname === '/api/verify-vvip') {
    const username = parsedUrl.searchParams.get('username');
    const isVvip = db.vvip.find(v => v.username.toLowerCase() === (username || '').toLowerCase());
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ vvip: !!isVvip }));
    return;
  }

  // 3. API: Register User dari Web
  if (pathname === '/api/users/register' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        if (data.username && !db.users.find(u => u.username === data.username)) {
          db.users.push({ 
            id: Date.now().toString(), 
            username: data.username, 
            name: data.name || data.username, 
            joinedAt: Date.now(), 
            source: 'website' 
          });
          saveDB();
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      } catch (e) { res.writeHead(400); res.end('Bad Request'); }
    });
    return;
  }

  // 4. Serve index.html dan file statis lainnya
  let filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath);
    const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' }[ext] || 'text/plain';
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404); res.end('404 Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`🚀 Web Server running on port ${PORT}`);
});

// ============ TELEGRAM BOT LOGIC ============
async function botApi(method, body) {
  try {
    const res = await fetch(`${API_URL}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return await res.json();
  } catch (e) { return { ok: false }; }
}

// ============ MENU BUILDER ============
async function sendMenu(chatId, msgId, menuType, notice = '') {
  let text = '';
  let keyboard = [];

  if (menuType === 'main') {
    text = `🎉 *ZENFIX CONTROL PANEL*\n\n` +
           `👨‍💻 Developer: @ZenXyzzzYour\n\n` +
           `📊 *Status Sistem:*\n` +
           `🌐 Website : ${db.maintenance.website ? '🔴 Maintenance' : '🟢 Online'}\n` +
           `🛠️ Tools   : ${db.maintenance.tools ? '🔴 Maintenance' : '🟢 Online'}\n` +
           `👥 Users   : ${db.users.length}\n` +
           `💎 VVIP    : ${db.vvip.length}\n\n` +
           `Silakan pilih menu di bawah:`;
    keyboard = [
      [{ text: '🌐 Website Control', callback_data: 'menu_web' }, { text: '🛠️ Tools Control', callback_data: 'menu_tools' }],
      [{ text: '👥 User Management', callback_data: 'menu_users' }, { text: '💎 VVIP Management', callback_data: 'menu_vvip' }],
      [{ text: '⚙️ Settings', callback_data: 'menu_settings' }, { text: '📊 Statistics', callback_data: 'menu_stats' }],
      [{ text: '📢 Broadcast', callback_data: 'act_broadcast' }, { text: '💾 Backup DB', callback_data: 'act_backup' }]
    ];
  } 
  else if (menuType === 'web') {
    text = `🌐 *WEBSITE CONTROL*\n\n` +
           `Status  : ${db.maintenance.website ? '🔴 Maintenance' : '🟢 Online'}\n` +
           `Pesan   : ${db.maintenance.message}\n\n` +
           `Pilih aksi di bawah:`;
    keyboard = [
      [{ text: db.maintenance.website ? '🟢 Set Online' : '🔴 Set Maintenance', callback_data: 'act_toggle_web' }],
      [{ text: '📝 Set Pesan Maintenance', callback_data: 'act_set_maint_msg' }],
      [{ text: '📢 Set Announcement', callback_data: 'act_set_ann' }],
      [{ text: '🔙 Kembali', callback_data: 'menu_main' }]
    ];
  }
  else if (menuType === 'tools') {
    text = `🛠️ *TOOLS CONTROL*\n\n` +
           `Status : ${db.maintenance.tools ? '🔴 Maintenance' : '🟢 Online'}\n\n` +
           `Pilih aksi di bawah:`;
    keyboard = [
      [{ text: db.maintenance.tools ? '🟢 Set Online' : '🔴 Set Maintenance', callback_data: 'act_toggle_tools' }],
      [{ text: '➕ Tambah Tool', callback_data: 'act_add_tool' }, { text: '📋 List Tools', callback_data: 'act_list_tools' }],
      [{ text: '🔙 Kembali', callback_data: 'menu_main' }]
    ];
  }
  else if (menuType === 'users') {
    text = `👥 *USER MANAGEMENT*\n\n` +
           `Total User : ${db.users.length}\n\n` +
           `Pilih aksi di bawah:`;
    keyboard = [
      [{ text: '📋 List User', callback_data: 'act_list_users' }],
      [{ text: '🔍 Cari User', callback_data: 'act_search_user' }],
      [{ text: '🔙 Kembali', callback_data: 'menu_main' }]
    ];
  }
  else if (menuType === 'vvip') {
    text = `💎 *VVIP MANAGEMENT*\n\n` +
           `Total VVIP : ${db.vvip.length}\n\n` +
           `Pilih aksi di bawah:`;
    keyboard = [
      [{ text: '➕ Add VVIP', callback_data: 'act_add_vvip' }],
      [{ text: '📋 List VVIP', callback_data: 'act_list_vvip' }, { text: '❌ Delete VVIP', callback_data: 'act_del_vvip' }],
      [{ text: '🔙 Kembali', callback_data: 'menu_main' }]
    ];
  }
  else if (menuType === 'settings') {
    text = `⚙️ *PENGATURAN*\n\n` +
           `Kelola pengaturan bot dan website di sini.`;
    keyboard = [
      [{ text: '📝 Set API Key', callback_data: 'act_set_apikey' }],
      [{ text: '🔙 Kembali', callback_data: 'menu_main' }]
    ];
  }
  else if (menuType === 'stats') {
    text = `📊 *STATISTIK*\n\n` +
           `👥 Total Users : ${db.users.length}\n` +
           `💎 Total VVIP  : ${db.vvip.length}\n` +
           `🌐 Web Status  : ${db.maintenance.website ? 'Maintenance' : 'Online'}`;
    keyboard = [[{ text: '🔙 Kembali', callback_data: 'menu_main' }]];
  }

  const finalText = notice ? `📢 _${notice}_\n\n${text}` : text;
  const replyMarkup = { inline_keyboard: keyboard };

  if (msgId) {
    // Edit pesan teks (jika sebelumnya sudah ada)
    let res = await botApi('editMessageCaption', { chat_id: chatId, message_id: msgId, caption: finalText, parse_mode: 'Markdown', reply_markup: replyMarkup });
    if (!res.ok) {
      res = await botApi('editMessageText', { chat_id: chatId, message_id: msgId, text: finalText, parse_mode: 'Markdown', reply_markup: replyMarkup });
    }
    if (!res.ok) {
      await botApi('deleteMessage', { chat_id: chatId, message_id: msgId });
      await botApi('sendPhoto', { chat_id: chatId, photo: LOGO_URL, caption: finalText, parse_mode: 'Markdown', reply_markup: replyMarkup });
    }
  } else {
    // Kirim pesan baru dengan GAMBAR
    await botApi('sendPhoto', { chat_id: chatId, photo: LOGO_URL, caption: finalText, parse_mode: 'Markdown', reply_markup: replyMarkup });
  }
}

// ============ STATE MANAGEMENT (Untuk Input) ============
const sessions = {};

// ============ UPDATE HANDLER ============
async function handleUpdate(update) {
  // --- HANDLE PESAN TEKS ---
  if (update.message) {
    const msg = update.message;
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const text = msg.text || '';

    // Simpan user ke database jika belum ada
    if (!db.users.find(u => u.id === userId || u.username === msg.from.username)) {
      db.users.push({ 
        id: userId, 
        username: msg.from.username || msg.from.first_name, 
        name: msg.from.first_name, 
        joinedAt: Date.now(), 
        source: 'telegram' 
      });
      saveDB();
    }

    // Cek jika user sedang dalam input state
    if (sessions[userId]) {
      if (text === '/cancel') {
        delete sessions[userId];
        return botApi('sendMessage', { chat_id: chatId, text: '❌ Dibatalkan.' });
      }
      
      const act = sessions[userId].action;
      
      // PROSES INPUT
      if (act === 'set_maint_msg') {
        db.maintenance.message = text;
        saveDB(); delete sessions[userId];
        return sendMenu(chatId, null, 'web', '✅ Pesan Maintenance diperbarui!');
      }
      if (act === 'set_ann') {
        db.announcement = text;
        saveDB(); delete sessions[userId];
        return sendMenu(chatId, null, 'web', '✅ Announcement diperbarui!');
      }
      if (act === 'add_vvip') {
        const uname = text.toLowerCase();
        if (!db.vvip.find(v => v.username.toLowerCase() === uname)) {
          db.vvip.push({ username: uname, addedAt: Date.now() });
          saveDB(); delete sessions[userId];
          return sendMenu(chatId, null, 'vvip', `✅ @${uname} berhasil ditambahkan ke VVIP!`);
        } else {
          delete sessions[userId];
          return sendMenu(chatId, null, 'vvip', `⚠️ @${uname} sudah ada di daftar VVIP.`);
        }
      }
      if (act === 'broadcast') {
        delete sessions[userId];
        botApi('sendMessage', { chat_id: chatId, text: '⏳ Mengirim broadcast...' });
        let count = 0;
        for (const u of db.users) {
          try {
            await botApi('sendMessage', { chat_id: u.id, text: `📢 *BROADCAST*\n\n${text}`, parse_mode: 'Markdown' });
            count++;
            await new Promise(r => setTimeout(r, 50)); // Delay untuk hindari limit Telegram
          } catch(e){}
        }
        return botApi('sendMessage', { chat_id: chatId, text: `✅ Broadcast selesai ke ${count} user.` });
      }
      if (act === 'add_tool') {
        // Format: Nama|Kategori|Deskripsi
        const parts = text.split('|');
        if(parts.length >= 2) {
          db.tools.push({ id: Date.now().toString(), name: parts[0], category: parts[1], desc: parts[2] || '' });
          saveDB(); delete sessions[userId];
          return sendMenu(chatId, null, 'tools', `✅ Tool ${parts[0]} berhasil ditambahkan!`);
        } else {
          return botApi('sendMessage', { chat_id: chatId, text: '❌ Format salah. Gunakan: Nama|Kategori|Deskripsi' });
        }
      }

      delete sessions[userId];
    }

    // --- HANDLE COMMAND ---
    if (text === '/start' || text === '/menu') {
      if (userId !== OWNER_ID) {
        return botApi('sendMessage', { 
          chat_id: chatId, 
          text: `Halo ${msg.from.first_name}!\n\nBot ini adalah Control Panel untuk Website Zenfix.\nJika kamu ingin menjadi VVIP, silakan hubungi Owner: @ZenXyzzzYour\n\nID Kamu: \`${userId}\``, 
          parse_mode: 'Markdown' 
        });
      }
      return sendMenu(chatId, null, 'main');
    }
  }

  // --- HANDLE TOMBOL (CALLBACK QUERY) ---
  if (update.callback_query) {
    const cb = update.callback_query;
    const chatId = cb.message.chat.id;
    const msgId = cb.message.message_id;
    const userId = cb.from.id;
    const data = cb.data;

    // Validasi Owner
    if (userId !== OWNER_ID) {
      return botApi('answerCallbackQuery', { callback_query_id: cb.id, text: '❌ Akses Ditolak. Khusus Owner!', show_alert: true });
    }

    await botApi('answerCallbackQuery', { callback_query_id: cb.id });

    // --- NAVIGASI MENU ---
    if (data === 'menu_main') return sendMenu(chatId, msgId, 'main');
    if (data === 'menu_web') return sendMenu(chatId, msgId, 'web');
    if (data === 'menu_tools') return sendMenu(chatId, msgId, 'tools');
    if (data === 'menu_users') return sendMenu(chatId, msgId, 'users');
    if (data === 'menu_vvip') return sendMenu(chatId, msgId, 'vvip');
    if (data === 'menu_settings') return sendMenu(chatId, msgId, 'settings');
    if (data === 'menu_stats') return sendMenu(chatId, msgId, 'stats');

    // --- AKSI WEB ---
    if (data === 'act_toggle_web') {
      db.maintenance.website = !db.maintenance.website;
      saveDB();
      return sendMenu(chatId, msgId, 'web', `Website: ${db.maintenance.website ? 'MAINTENANCE' : 'ONLINE'}`);
    }
    if (data === 'act_set_maint_msg') {
      sessions[userId] = { action: 'set_maint_msg' };
      return botApi('sendMessage', { chat_id: chatId, text: '📝 Ketik pesan maintenance baru:' });
    }
    if (data === 'act_set_ann') {
      sessions[userId] = { action: 'set_ann' };
      return botApi('sendMessage', { chat_id: chatId, text: '📢 Ketik announcement baru:' });
    }

    // --- AKSI TOOLS ---
    if (data === 'act_toggle_tools') {
      db.maintenance.tools = !db.maintenance.tools;
      saveDB();
      return sendMenu(chatId, msgId, 'tools', `Tools: ${db.maintenance.tools ? 'MAINTENANCE' : 'ONLINE'}`);
    }
    if (data === 'act_add_tool') {
      sessions[userId] = { action: 'add_tool' };
      return botApi('sendMessage', { chat_id: chatId, text: 'Format: `Nama Tool|Kategori|Deskripsi`\nContoh: `TikTok Downloader|Downloader|Download video tanpa watermark`', parse_mode: 'Markdown' });
    }
    if (data === 'act_list_tools') {
      let list = db.tools.length ? db.tools.map((t,i)=>`${i+1}. ${t.name} (${t.category})`).join('\n') : 'Belum ada tools tambahan.';
      return botApi('sendMessage', { chat_id: chatId, text: `📋 *LIST TOOLS*\n\n${list}`, parse_mode: 'Markdown' });
    }

    // --- AKSI USER ---
    if (data === 'act_list_users') {
      let list = db.users.slice(-20).map((u, i) => `${i+1}. ${u.name || u.username} (${u.source})`).join('\n');
      return botApi('sendMessage', { chat_id: chatId, text: `👥 *20 USER TERAKHIR*\n\n${list || 'Kosong'}`, parse_mode: 'Markdown' });
    }
    if (data === 'act_search_user') {
      sessions[userId] = { action: 'search_user' };
      return botApi('sendMessage', { chat_id: chatId, text: '🔍 Ketik username yang ingin dicari:' });
    }

    // --- AKSI VVIP ---
    if (data === 'act_add_vvip') {
      sessions[userId] = { action: 'add_vvip' };
      return botApi('sendMessage', { chat_id: chatId, text: '💎 Ketik username website yang ingin dijadikan VVIP:' });
    }
    if (data === 'act_list_vvip') {
      let list = db.vvip.length ? db.vvip.map((v,i)=>`${i+1}. ${v.username}`).join('\n') : 'Belum ada VVIP.';
      return botApi('sendMessage', { chat_id: chatId, text: `💎 *LIST VVIP*\n\n${list}`, parse_mode: 'Markdown' });
    }
    if (data === 'act_del_vvip') {
      if (!db.vvip.length) return sendMenu(chatId, msgId, 'vvip', 'Kosong.');
      // Tampilkan tombol untuk hapus VVIP
      let rows = db.vvip.slice(-10).map(v => [{ text: `❌ ${v.username}`, callback_data: `del_vvip_${v.username}` }]);
      rows.push([{ text: '🔙 Kembali', callback_data: 'menu_vvip' }]);
      return botApi('sendMessage', { chat_id: chatId, text: 'Pilih VVIP yang ingin dihapus:', reply_markup: { inline_keyboard: rows } });
    }
    if (data.startsWith('del_vvip_')) {
      const uname = data.replace('del_vvip_', '');
      db.vvip = db.vvip.filter(v => v.username !== uname);
      saveDB();
      return sendMenu(chatId, msgId, 'vvip', `✅ @${uname} dihapus dari VVIP!`);
    }

    // --- LAINNYA ---
    if (data === 'act_broadcast') {
      sessions[userId] = { action: 'broadcast' };
      return botApi('sendMessage', { chat_id: chatId, text: '📢 Ketik pesan broadcast yang ingin dikirim ke semua user:' });
    }
    if (data === 'act_backup') {
      const backup = JSON.stringify(db, null, 2);
      return botApi('sendDocument', { 
        chat_id: chatId, 
        document: Buffer.from(backup), 
        filename: `backup_db_${Date.now()}.json` 
      }, { filename: 'backup.json', contentType: 'application/json' });
    }
  }
}

// ============ POLLING SYSTEM ============
let offset = 0;
async function poll() {
  try {
    const res = await botApi('getUpdates', { offset, timeout: 30 });
    if (res.ok && res.result.length > 0) {
      for (const update of res.result) {
        offset = update.update_id + 1;
        await handleUpdate(update);
      }
    }
  } catch (e) { console.error('Polling Error:', e.message); } 
  finally { setTimeout(poll, 1000); }
}

// ============ START BOT ============
botApi('getMe').then(res => {
  if (res.ok) {
    console.log(`\n🤖 Bot @${res.result.username} ONLINE!`);
    console.log(`👑 Owner ID: ${OWNER_ID}`);
    poll();
  } else {
    console.log('❌ Token Bot Tidak Valid!');
  }
});