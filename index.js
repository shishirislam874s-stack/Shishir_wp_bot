import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys'
import pino from 'pino'
import qrcode from 'qrcode-terminal'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const commands = new Map()

// Function to load all commands from the commands folder
async function loadCommands() {
  commands.clear()
  const commandsPath = path.join(__dirname, 'commands')
  
  if (!fs.existsSync(commandsPath)) {
    fs.mkdirSync(commandsPath)
  }

  const files = fs.readdirSync(commandsPath).filter(f => f.endsWith('.js'))
  
  for (const file of files) {
    try {
      const filePath = path.join(commandsPath, file)
      // Clear cache so we can reload updated files
      const modulePath = `file://\( {filePath}?update= \){Date.now()}`
      const cmd = await import(modulePath)
      
      if (cmd.default?.name) {
        commands.set(cmd.default.name, cmd.default)
        if (cmd.default.aliases) {
          cmd.default.aliases.forEach(alias => commands.set(alias, cmd.default))
        }
        console.log(`Loaded: ${cmd.default.name}`)
      }
    } catch (err) {
      console.error(`Error loading ${file}:`, err.message)
    }
  }
  console.log(`Total commands: ${commands.size}`)
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth_info')
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    browser: ['Dynamic Bot', 'Chrome', '1.0.0']
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
      console.log('\nScan this QR code with WhatsApp:\n')
      qrcode.generate(qr, { small: true })
    }

    if (connection === 'open') {
      console.log('Bot connected successfully!')
    }

    if (connection === 'close') {
      const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut
      console.log('Connection closed. Reconnecting:', shouldReconnect)
      if (shouldReconnect) startBot()
    }
  })

  // Message handler
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0]
    if (!msg.message || msg.key.fromMe) return

    const text = msg.message.conversation || 
                 msg.message.extendedTextMessage?.text || ''
    
    if (!text.startsWith('!')) return

    const args = text.slice(1).trim().split(/ +/)
    const commandName = args.shift().toLowerCase()
    const command = commands.get(commandName)

    if (!command) return

    try {
      await command.execute(sock, msg, args)
    } catch (err) {
      console.error(err)
      await sock.sendMessage(msg.key.remoteJid, { text: 'Error while executing the command.' })
    }
  })

  // Load commands on start
  await loadCommands()
  
  // Make available globally so the reload command can use them
  global.loadCommands = loadCommands
  global.commands = commands
}

startBot()
