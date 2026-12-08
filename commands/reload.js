export default {
  name: 'reload',
  aliases: ['rl'],
  description: 'Reload all commands without restarting the bot',
  async execute(sock, msg) {
    await global.loadCommands()
    await sock.sendMessage(msg.key.remoteJid, { 
      text: `Commands reloaded successfully!\nTotal commands: ${global.commands.size}` 
    })
  }
}
