const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField } = require('discord.js');
const globalConfig = require('../config.json');

module.exports = {
  name: 'jail',
  description: 'Jail a member with a reason',
  async execute(message, args, client, db, config, prefixUsed) {
    const prefix = prefixUsed || '+';
    const guildId = message.guild.id;

    const isStaff = message.member.roles.cache.some(r => config.staffRoleIds.includes(r.id)) ||
      message.member.permissions.has(PermissionsBitField.Flags.Administrator);

    if (!isStaff) {
      return message.reply({
        embeds: [new EmbedBuilder()
          .setDescription("<a:Warning:1383779546033160212>  Only **staff members** or **admins** can use this command.")
          .setColor(0x2f3136).setTimestamp()]
      });
    }

    if (!args[1]) {
      return message.reply({
        embeds: [new EmbedBuilder()
          .setAuthor({ name: '⌘ Command' })
          .setDescription([
            '<:icons8cmd64:1396276488625586197>   Jail a member with a reason.',
            '```',
            `   ⮑  ${prefix}jail <@user|ID> [reason]`,
            '```'
          ].join('\n'))
          .setColor(0x2f3136)
          .setFooter({ text: 'ɢᴏᴛ ᴀʟᴛ ғ4    • Commands ɢᴏᴛ ᴀʟᴛ ғ4 ' })
          .setTimestamp()]
      });
    }

    const mention = args[1].match(/^<@!?([0-9]+)>$/);
    const userId = mention ? mention[1] : args[1];

    let member;
    try {
      member = await message.guild.members.fetch(userId);
    } catch {
      return message.reply({
        embeds: [new EmbedBuilder()
          .setDescription("❌ Member not found.")
          .setColor(0x2f3136)]
      });
    }
if (member.user.bot) {
  return message.reply({
    embeds: [new EmbedBuilder()
      .setDescription("❌ You cannot jail a bot Azebi .")
      .setColor(0x2f3136).setTimestamp()]
  });
}

    if (member.roles.cache.has(config.jailRoleId)) {
      return message.reply({
        embeds: [new EmbedBuilder()
          .setDescription("<:jail:1383779421005287515> **This member is already jailed.**")
          .setColor(0x2f3136).setTimestamp()]
      });
    }

    if (member.id === message.author.id) {
      return message.reply({
        embeds: [new EmbedBuilder()
          .setDescription("❌ You cannot jail yourself.")
          .setColor(0x2f3136).setTimestamp()]
      });
    }

    if (message.author.id !== message.guild.ownerId) {
  const targetPosition = member.roles.highest.position;
  const authorPosition = message.member.roles.highest.position;
  const botPosition = message.guild.members.me.roles.highest.position;

  if (targetPosition >= authorPosition) {
    return message.reply({
      embeds: [new EmbedBuilder()
        .setDescription("❌ You do not have permission to jail someone with a higher or equal role than you.")
        .setColor(0x2f3136).setTimestamp()]
    });
  }

  if (targetPosition >= botPosition) {
    return message.reply({
      embeds: [new EmbedBuilder()
        .setDescription("❌ I cannot jail this member because their role is higher or equal to mine.")
        .setColor(0x2f3136).setTimestamp()]
    });
  }
}


    if (member.roles.highest.position >= message.guild.members.me.roles.highest.position) {
      return message.reply({
        embeds: [new EmbedBuilder()
          .setDescription("❌ I cannot jail this member due to role hierarchy.")
          .setColor(0x2f3136).setTimestamp()]
      });
    }

    const reason = args.slice(2).join(" ");
    if (!reason) {
      return message.reply({
        embeds: [new EmbedBuilder()
          .setDescription("❌ Please provide a reason.")
          .setColor(0x2f3136).setTimestamp()]
      });
    }

    const rolesBackup = member.roles.cache.map(r => r.id).join(",");
    if (!rolesBackup || rolesBackup.length === 0) {
      return message.reply({
        embeds: [new EmbedBuilder()
          .setDescription("⚠️ Cannot jail this member because they have no roles.")
          .setColor(0x2f3136).setTimestamp()]
      });
    }

    db.run("CREATE TABLE IF NOT EXISTS jailBackup (guildId TEXT, userId TEXT, roles TEXT)");
    db.run("REPLACE INTO jailBackup (guildId, userId, roles) VALUES (?, ?, ?)", [guildId, member.id, rolesBackup]);

    await member.roles.set([
      config.jailRoleId,
      ...(member.roles.cache.has(config.boosterRoleId) ? [config.boosterRoleId] : [])
    ]);

    // Send DM
    await member.send({
      embeds: [
        new EmbedBuilder()
          .setTitle('<:jail:1383779421005287515> You have been jailed')
          .setDescription(`> <a:Peepo_Jail:1387136891484373252> You were jailed in **${message.guild.name}** for:\n**Reason:** ${reason}`)
          .setImage(globalConfig.banners?.jail?.dm || null)
          .setColor(0x2f3136).setTimestamp()
      ],
      components: [
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setLabel('• ɢᴏᴛ ᴀʟᴛ ғ4   ')
            .setStyle(ButtonStyle.Secondary)
            .setCustomId('Zaw_Goat_disabled')
            .setDisabled(true)
        )
      ]
    }).catch(() => {});

    // Log
    const logChannel = await message.guild.channels.fetch(config.jailLogChannelId).catch(() => null);
    if (logChannel) {
      logChannel.send({
        embeds: [
          new EmbedBuilder()
            .setAuthor({ name: `${config.guildName} • Jail Logs`, iconURL: message.guild.iconURL() })
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .addFields(
              { name: "➥ Member", value: `${member} | \`${member.id}\`` },
              { name: "➥ Jailed By", value: `${message.author} | \`${message.author.id}\`` },
              { name: "➥ Reason", value: reason },
              { name: "➥ Time", value: `<t:${Math.floor(Date.now() / 1000)}:R>` },
              { name: "➥ Account Created", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>` }
            )
            .setImage(globalConfig.banners?.jail?.log || null)
            .setFooter({ text: `${config.guildName} • ɢᴏᴛ ᴀʟᴛ ғ4   `, iconURL: message.guild.iconURL() })
            .setColor(0x2f3136).setTimestamp()
        ]
      });
    }

    return message.reply({
      embeds: [
        new EmbedBuilder()
          .setDescription(`<a:Peepo_Jail:1387136891484373252> 〆 Jail Successful`)
          .setColor(0x2f3136).setTimestamp()
      ]
    });
  }
};
