const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const express = require('express');
const pino = require('pino');
const qrcode = require('qrcode-terminal');

const app = express();
const PORT = process.env.PORT || 3000;
app.get('/', (req, res) => res.send('NS BOT is Online! 🔥'));
app.listen(PORT, () => console.log('NS BOT Web Server Running on ' + PORT));

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const { version } = await fetchLatestBaileysVersion();
  
  const sock = makeWASocket({
    version,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: true,
    auth: state,
    browser: ['NS BOT', 'Chrome', '1.0.0']
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      console.log('=== SCAN THIS QR FOR NS BOT ===');
      qrcode.generate(qr, { small: true });
    }
    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
      console.log('Connection closed, reconnecting...', shouldReconnect);
      if (shouldReconnect) startBot();
    } else if (connection === 'open') {
      console.log('✅ NS BOT Connected Successfully!');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;
    const from = msg.key.remoteJid;
    const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';

    if (text === '.ping') {
      await sock.sendMessage(from, { text: '🏓 Pong! NS BOT Online!' });
    }
    if (text === '.menu' || text === '.help') {
      await sock.sendMessage(from, { text: `*🤖 NS BOT - MENU*\n\n*.ping* - Bot Online da balanna\n*.menu* - Menu eka\n*.owner* - Owner info\n*.sticker* - Photo ekak sticker karanna\n\n_Powered by NS BOT_ 🔥` });
    }
    if (text === '.owner') {
      await sock.sendMessage(from, { text: '👑 NS BOT Owner: Sithara\n📱 Contact for NS BOT' });
    }
    if (text === '.sticker') {
      await sock.sendMessage(from, { text: '📸 Sticker karanna photo ekak ewala caption ekata .sticker kiyala gahanna!' });
    }
  });
}

startBot();
