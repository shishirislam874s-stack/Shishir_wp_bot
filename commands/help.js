export default {
  name: 'help',
  aliases: ['menu', 'h'],
  description: 'Show all available commands',
  async execute(sock, msg) {
    let text = '*Available Commands:*\n\n'
    const unique = new Set()
    
    for (const [name, cmd] of global.commands) {
      if (!unique.has(cmd.name)) {
        unique.add(cmd.name)
        text += `• *!${cmd.name}* - ${cmd.description || 'No description'}\n`
      }
    }
    
    await sock.sendMessage(msg.key.remoteJid, { text })
  }
}
