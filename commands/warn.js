const { EmbedBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle, PermissionsBitField } = require('discord.js');
const globalConfig = require('../config.json');

module.exports = {
  name: 'warn',
  description: 'Warn a user',

  async execute(message, args, client, db, config) {
    const prefix = config.prefix || '+';

    if (!args[1]) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setTitle('⌘ Command')
            .setDescription([
              '<:icons8cmd64:1396276488625586197>   Warn a user',
              '```',
              `   ⮑  ${prefix}warn <@user|ID> [reason]`,
              '```'
            ].join('\n'))
            .setFooter({ text: 'ɢᴏᴛ ᴀʟᴛ ғ4    • Commands ɢᴏᴛ ᴀʟᴛ ғ4 ' })
            .setColor(0x2f3136)
            .setTimestamp()
        ]
      });
    }

    const allowed = message.member.roles.cache.some(r => config.staffRoleIds.includes(r.id)) ||
      message.member.permissions.has(PermissionsBitField.Flags.Administrator);

    if (!allowed) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setDescription('<a:Warning:1383779546033160212>  Only **staff members** or **admins** can use this command.')
            .setColor(0x2f3136)
            .setTimestamp()
        ]
      });
    }

    const mention = args[1].match(/^<@!?(\d+)>$/);
    const userId = mention ? mention[1] : args[1];

    let member;
    try {
      member = await message.guild.members.fetch(userId);
    } catch {
      return message.reply({
        embeds: [new EmbedBuilder().setDescription('❌ Member not found.').setColor(0x2f3136)]
      });
    }

    if (member.user.bot) {
      return message.reply({
        embeds: [new EmbedBuilder().setDescription("❌ You cannot warn a bot.").setColor(0x2f3136).setTimestamp()]
      });
    }

    if (member.id === message.author.id) {
      return message.reply({
        embeds: [new EmbedBuilder().setDescription("❌ You cannot warn yourself.").setColor(0x2f3136).setTimestamp()]
      });
    }

    const targetPosition = member.roles.highest.position;
    const authorPosition = message.member.roles.highest.position;
    const botPosition = message.guild.members.me.roles.highest.position;

    if (message.author.id !== message.guild.ownerId && targetPosition >= authorPosition) {
      return message.reply({
        embeds: [new EmbedBuilder().setDescription("❌ You cannot warn someone with a higher or equal role than you.").setColor(0x2f3136).setTimestamp()]
      });
    }

    if (targetPosition >= botPosition) {
      return message.reply({
        embeds: [new EmbedBuilder().setDescription("❌ I cannot warn this member because their role is higher or equal to mine.").setColor(0x2f3136).setTimestamp()]
      });
    }

    const reason = args.slice(2).join(" ") || "No reason provided.";

    db.run("INSERT INTO warns (guildId, userId, reason, staffId, date) VALUES (?, ?, ?, ?, ?)", [
      message.guild.id,
      member.id,
      reason,
      message.author.id,
      new Date().toISOString()
    ]);

    // Compter les warns actuels
    let warnCount = 0;
    await new Promise((resolve) => {
      db.all("SELECT * FROM warns WHERE guildId = ? AND userId = ?", [message.guild.id, member.id], (err, rows) => {
        if (rows) warnCount = rows.length;
        resolve();
      });
    });

    // DM au warné
    await member.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`<a:MV_animated_warn:1383792960117805077> Warning Received`)
          .setDescription(`> <a:Warning:1383779546033160212> You have received a warning in **${message.guild.name}**.\n**Reason:** ${reason}`)
          .setImage(globalConfig.banners.warn.dm)
          .setColor(0xFFA500)
          .setTimestamp()
      ],
      components: [
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setLabel(`${message.guild.name}`)
            .setStyle(ButtonStyle.Secondary)
            .setCustomId('zaw_goat_disabled')
            .setDisabled(true)
        )
      ]
    }).catch(() => { });

    // Log channel
    const logChannel = await message.guild.channels.fetch(config.warnLogChannelId).catch(() => null);
    if (logChannel) {
      logChannel.send({
        embeds: [
          new EmbedBuilder()
            .setAuthor({ name: `• Warn Logs`, iconURL: message.guild.iconURL() })
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .addFields(
              { name: "➥ Member", value: `${member} | \`${member.id}\`` },
              { name: "➥ Warned By", value: `${message.author} | \`${message.author.id}\`` },
              { name: "➥ Reason", value: reason },
              { name: "➥ Warned At", value: `<t:${Math.floor(Date.now() / 1000)}:R>` },
              { name: "➥ Account Created", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>` },
              { name: "➥ Total Warns", value: `**${warnCount}**` }
            )
            .setImage(globalConfig.banners.warn.log)
            .setFooter({ text: `${message.guild.name} • ɢᴏᴛ ᴀʟᴛ ғ4   `, iconURL: message.guild.iconURL() })
            .setColor(0xFFA500)
            .setTimestamp()
        ]
      });
    }

    // Si 4 warns, remove tous les rôles sauf booster et jail si possible
    if (warnCount >= 4) {
      const booster = config.boosterRoleId;
      const jail = config.jailRoleId;

      const rolesToKeep = member.roles.cache.has(booster) ? [booster] : [];

      if (targetPosition < botPosition) {
        await member.roles.set([...rolesToKeep, jail]);
        await member.send({
          embeds: [
            new EmbedBuilder()
              .setTitle('<:jail:1383779421005287515> You have been jailed')
              .setDescription(`> You received 4 warns in **${message.guild.name}** and have been jailed automatically.`)
              .setColor(0x2f3136)
              .setImage(globalConfig.banners?.jail?.dm || null)
              .setTimestamp()
          ]
        }).catch(() => {});
      } else {
        await member.roles.set(rolesToKeep);
        await member.send({
          embeds: [
            new EmbedBuilder()
              .setTitle('⛔ Roles removed due to warnings')
              .setDescription(`> You received 4 warns in **${message.guild.name}**. Your roles have been removed but jail failed due to hierarchy.`)
              .setColor(0x2f3136)
              .setTimestamp()
          ]
        }).catch(() => {});
      }
    }

    // Confirmation finale
    return message.reply({
      embeds: [
        new EmbedBuilder()
          .setDescription(`<a:valid_yougataga_1:1385760540873195530> 〆 Warn issued to ${member}`)
          .setColor(0x2f3136)
          .setTimestamp()
      ]
    });
  }
};
