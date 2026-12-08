export default {
  name: 'ping',
  aliases: ['p'],
  description: 'Check if the bot is online',
  async execute(sock, msg) {
    await sock.sendMessage(msg.key.remoteJid, { text: 'Pong!' })
  }
}
