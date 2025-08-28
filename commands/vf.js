const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField,
  ComponentType
} = require('discord.js');
const globalConfig = require('../config.json');

module.exports = {
  name: 'v',
  aliases: ['vf'],
  description: 'Verify a user with Boy or Girl role and optional tag',
  async execute(message, args, client, db, config) {
    const prefix = config.prefix || '+';

    if (!args[1]) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setAuthor({ name: '⌘ Command' })
            .setDescription([
              '<:icons8cmd64:1396276488625586197>   Verify a user with the appropriate gender role.',
              '```',
              `   ⮑  ${prefix}v <@user|ID>`,
              '```'
            ].join('\n'))
            .setFooter({ text: 'ɢᴏᴛ ᴀʟᴛ ғ4    • Commands ɢᴏᴛ ᴀʟᴛ ғ4 ' })
            .setColor(0x2f3136)
            .setTimestamp()
        ]
      });
    }

    const isStaff = config.staffRoleIds?.some(id => message.member.roles.cache.has(id));
    const isAdmin = message.member.permissions.has(PermissionsBitField.Flags.Administrator);
    if (!isStaff && !isAdmin) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setDescription("⛔ You are not allowed to use this command.")
            .setColor(0x2f3136)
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
        embeds: [
          new EmbedBuilder()
            .setDescription("❌ Member not found.")
            .setColor(0x2f3136)
        ]
      });
    }

    if (member.roles.cache.has(config.boyRoleId) || member.roles.cache.has(config.girlRoleId)) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setDescription(`<a:MV_animated_warn:1383792960117805077> 〆 This member is already verified.`)
            .setColor(0x2f3136)
            .setTimestamp()
        ]
      });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('verify_boy').setLabel('  ♂️ 〃Boy').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('verify_girl').setLabel('  ♀️ 〃Girl').setStyle(ButtonStyle.Danger)
    );

    const reply = await message.reply({
      embeds: [
        new EmbedBuilder()
          .setDescription(`<a:SoftbankQuestion:1387135126286372874> **Please choose the role to verify <@${member.id}>:**`)
          .setColor(0x2f3136)
          .setTimestamp()
      ],
      components: [row]
    });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 30000,
      max: 1
    });

    collector.on('collect', async (interaction) => {
      if (interaction.user.id !== message.author.id) {
        return interaction.reply({ content: "```⛔ You are not the command author.```", ephemeral: true });
      }

      await interaction.deferUpdate();

      const gender = interaction.customId === 'verify_boy' ? 'boy' : 'girl';
      const tag = gender === 'boy' ? config.tagBoy : config.tagGirl;
      const roleId = gender === 'boy' ? config.boyRoleId : config.girlRoleId;

      try {
        if (config.noVerifyRoleId && member.roles.cache.has(config.noVerifyRoleId)) {
          await member.roles.remove(config.noVerifyRoleId);
        }
        await member.roles.add(roleId);
      } catch {
        return message.channel.send({ content: "```❌ Failed to assign role.```" });
      }

      // ===== Nickname logic (GLOBAL display name + tag, trimmed to 32) =====
      if (tag) {
        // Prefer global profile name, then server display name, then username
        const srcName =
          member.user.globalName ||
          member.displayName ||
          member.user.username;

        // Remove spaces from the base name
        const cleaned = srcName.replace(/\s+/g, '');

        // Compose with tag and keep within Discord 32-char limit
        const tagWithSpace = `${tag} `;
        const MAX = 32;
        const allowedNameLength = Math.max(0, MAX - tagWithSpace.length);

        const trimmed = cleaned.length > allowedNameLength
          ? cleaned.slice(0, allowedNameLength)
          : cleaned;

        const finalNickname = `${tagWithSpace}${trimmed}`;

        try {
          await member.setNickname(finalNickname);
        } catch {
          await message.channel.send(
            `<:warning:1385756832643154042> Could not apply tag to <@${member.id}>: nickname too long or restricted.`
          );
        }
      }
      // ===== end nickname logic =====

      await reply.edit({
        embeds: [
          new EmbedBuilder()
            .setDescription(`<a:verify:1387136120856383528> 〆 Successfully Verified.`)
            .setColor(0x2f3136)
            .setTimestamp()
        ],
        components: []
      });

      await member.send({
        embeds: [
          new EmbedBuilder()
            .setAuthor({ name: 'Logged at', iconURL: 'https://media.discordapp.net/attachments/1299884084356579439/1397619078285230120/Chat.png?ex=688261b2&is=68811032&hm=1993cda6239c4720e25fe57d56d367645f8088b3a4912f215dab255a29858a9c&=&format=webp&quality=lossless&width=935&height=975' })
            .setTitle(`**__${message.guild.name}__**`)
            .setThumbnail('https://cdn.discordapp.com/icons/958340966396350514/a_icon.gif')
            .setDescription(`<a:Goose_Annouce_Right:1387127541340573806> Congrats, You Have Been Verified In ${message.guild.name} <a:vs_heart1:1385756673863450624>\n<a:CyanAnimatedHeart:1387128044006805597>\n\n<:member_glow:1387128150542123200>**Member :** <@${member.id}>        <a:TimerSand:1387128148612616202>**Time :** <t:${Math.floor(Date.now() / 1000)}:R>\n\n🔻 Powered by © ɢᴏᴛ ᴀʟᴛ ғ4 `)
            .setImage(globalConfig.banners.verify.dm)
            .setColor(0x2f3136)
            .setFooter({ text: 'By :Zaw' })
            .setTimestamp()
        ],
        components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder()
              .setLabel(message.guild.name)
              .setStyle(ButtonStyle.Secondary)
              .setCustomId('Zaw_Goat_disabled')
              .setDisabled(true)
          )
        ]
      }).catch(() => {});

      const logChannel = await message.guild.channels.fetch(config.verifyLogChannelId).catch(() => null);
      if (logChannel) {
        logChannel.send({
          embeds: [
            new EmbedBuilder()
              .setAuthor({ name: ` • ɢᴏᴛ ᴀʟᴛ ғ4    Verification •`, iconURL: message.guild.iconURL() })
              .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
              .addFields(
                { name: "➥ Member Information", value: `**User :** ${member}\n**Tag :** \`${member.user.tag}\`\n**ID :** \`${member.id}\`` },
                { name: "➥ Verificator :", value: `**Verified By :** ${message.author}\n**Tag :** \`${message.author.tag}\`\n**ID :** \`${message.author.id}\`` },
                { name: "➥ Time Info", value: `**Joined :** <t:${Math.floor(member.joinedTimestamp / 1000)}:R>\n**Verified :** <t:${Math.floor(Date.now() / 1000)}:R>` },
                { name: "➥ Role & Account", value: `**Role Type :** <@&${roleId}>\n**Created :** <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>` }
              )
              .setImage(globalConfig.banners.verify.log)
              .setColor(gender === 'boy' ? 0x00FF00 : 0xFF69B4)
              .setFooter({ text: `• ɢᴏᴛ ᴀʟᴛ ғ4   `, iconURL: message.guild.iconURL() })
              .setTimestamp()
          ]
        });
      }
    });
  }
};
