const { EmbedBuilder } = require('discord.js');
const { getConfig } = require('./db');

module.exports = (client) => {
  client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;

    const [cmdRaw, ...args] = message.content.trim().split(/\s+/);
    const cmd = cmdRaw.toLowerCase();

    const iconUrl = "https://cdn.discordapp.com/icons/958340966396350514/a_icon.png";
    const footer = { text: " • ɢᴏᴛ ᴀʟᴛ ғ4   ", icon_url: iconUrl };

    // helper: only accept @mention or numeric ID
    const extractId = (arg) => {
      if (!arg) return null;
      const m = arg.match(/^<@!?(\d{17,20})>$/);
      if (m) return m[1];
      if (/^\d{17,20}$/.test(arg)) return arg;
      return null;
    };

    // ==== Avatar Aliases ====
    if (['a', '+a', '&a'].includes(cmd)) {
      // no arg => self; if arg exists it must be mention/ID, else ignore silently
      let targetId = args[0] ? extractId(args[0]) : message.author.id;
      if (!targetId) return;

      let user = message.author;
      let member = message.member;

      if (targetId !== message.author.id) {
        try {
          user = await client.users.fetch(targetId, { force: true });
          member = await message.guild.members.fetch(user.id).catch(() => null);
        } catch {
          return; // silent on bad id
        }
      }

      const globalAvatar = user.displayAvatarURL({ dynamic: true, size: 1024 });
      const serverAvatar = member?.avatar
        ? member.displayAvatarURL({ dynamic: true, size: 1024 })
        : globalAvatar;

      const embed = new EmbedBuilder()
        .setAuthor({ name: user.username, iconURL: globalAvatar })
        .setTitle(`<a:SparkleStars:1387184554753790045> See in Full`)
        .setURL(globalAvatar)
        .setDescription(`<:2faces:1387185550590738462> ** Two Faces, One User**`)
        .setThumbnail(globalAvatar)
        .setImage(serverAvatar)
        .setColor(0x2f3136)
        .setFooter({
          text: `🔎・Queried By  ${message.author.username}`,
          iconURL: "https://cdn.discordapp.com/attachments/1299884084356579439/1397619078285230120/Chat.png?ex=688261b2&is=68811032&hm=1993cda6239c4720e25fe57d56d367645f8088b3a4912f215dab255a29858a9c&"
        })
        .setTimestamp();

      return message.reply({ embeds: [embed] });
    }

    if (['b', '+b', '&b', 'banner', 'serverbanner', 'sb', 'globalbanner', 'gb'].includes(cmd)) {
      let user = message.author;
      let isServerBanner = false;
      let isGlobalBanner = false;
      let showBoth = false;

      if (['serverbanner', 'sb'].includes(cmd)) isServerBanner = true;
      else if (['globalbanner', 'gb'].includes(cmd)) isGlobalBanner = true;
      else showBoth = true;

      // no arg => self; if arg exists it must be mention/ID, else ignore silently
      let targetId = args[0] ? extractId(args[0]) : message.author.id;
      if (!targetId) return;

      try {
        user = await client.users.fetch(targetId, { force: true });
      } catch {
        return; // silent on bad id
      }

      const globalBannerURL = user.bannerURL({ dynamic: true, size: 1024 });

      let serverBannerURL = null;
      let member = null;

      if (isServerBanner || showBoth) {
        try {
          member = await message.guild.members.fetch(user.id);
          if (member) {
            const fetchedMember = await message.guild.members.fetch({ user: user.id, force: true });
            if (fetchedMember.displayBannerURL) {
              serverBannerURL = fetchedMember.displayBannerURL({ dynamic: true, size: 1024 });
            }
          }
        } catch (error) {
          // if specifically serverBanner requested and user not in guild, ignore silently
          if (isServerBanner) return;
        }
      }

      const embeds = [];

      if ((isGlobalBanner || showBoth) && globalBannerURL) {
        embeds.push({
          title: `<a:Like:1387184552518225950>・${user.username}'s Global Banner`,
          image: { url: globalBannerURL },
          color: 0x2f3136,
          footer: {
            text: `🔎・Queried By ${message.author.username}`,
            iconURL: "https://cdn.discordapp.com/attachments/1299884084356579439/1397619078285230120/Chat.png?ex=688261b2&is=68811032&hm=1993cda6239c4720e25fe57d56d367645f8088b3a4912f215dab255a29858a9c&"
          },
          timestamp: new Date()
        });
      }

      if ((isServerBanner || showBoth) && serverBannerURL && serverBannerURL !== globalBannerURL) {
        embeds.push({
          title: `<a:Like:1387184552518225950>・${user.username}'s Server Banner`,
          image: { url: serverBannerURL },
          color: 0x2f3136,
          footer: {
            text: `🔎・Queried By ${message.author.username}`,
            iconURL: "https://cdn.discordapp.com/attachments/1299884084356579439/1397619078285230120/Chat.png?ex=688261b2&is=68811032&hm=1993cda6239c4720e25fe57d56d367645f8088b3a4912f215dab255a29858a9c&"
          },
          timestamp: new Date()
        });
      }

      if (embeds.length === 0) return; // no banners anywhere -> silent
      return message.reply({ embeds });
    }
// ==== Move Aliases + Logs ====
if (['aji', 'move', 'ser'].includes(cmd)) {
  const raw = args[0];
  const targetChannelId = args[1];

  const noPermEmbed = (desc) => ({
    embeds: [{
      title: `<:unvrf:1397296785428451509>   No Permission`,
      description: `<a:Warning:1383779546033160212>  \`\`\`${desc}\`\`\``,
      color: 0x2f3136, footer, timestamp: new Date()
    }]
  });

  const warnEmbed = (title, desc) => ({
    embeds: [{
      title, description: desc ?? undefined,
      color: 0x2f3136, footer, timestamp: new Date()
    }]
  });

  const pickAnnouncementChannel = (guild, voiceCh, fallback) => {
    const inSameCategory = guild.channels.cache
      .filter(c => c.parentId === voiceCh.parentId && c.isTextBased?.())
      .sort((a, b) => a.rawPosition - b.rawPosition)
      .first();

    return inSameCategory || guild.systemChannel || fallback || null;
  };

  const targetUserId = extractId(raw);
  if (!targetUserId) return;

  // check executor perms
  if (!message.member.permissions.has('Administrator') &&
      !message.member.permissions.has('MoveMembers')) {
    return message.reply(noPermEmbed("You don't have permission to move members."));
  }

  let member;
  try {
    member = await message.guild.members.fetch(targetUserId);
  } catch {
    return; // silent if not found
  }

  const sourceVC = member.voice?.channel ?? null;

  let voiceChannel;
  if (targetChannelId) {
    voiceChannel = message.guild.channels.cache.get(targetChannelId);
    if (!voiceChannel || voiceChannel.type !== 2) {
      return message.reply(warnEmbed(`<a:Warning:1383779546033160212>   Invalid Voice Channel ID.`));
    }
  } else {
    voiceChannel = message.member.voice?.channel ?? null;
    if (!voiceChannel) return; // silent
  }

  const execDestPerms = voiceChannel.permissionsFor(message.member);
  if (!execDestPerms?.has('ViewChannel')) {
    return message.reply(noPermEmbed("You can't move members to a channel you can't view."));
  }
  if (!execDestPerms?.has('Connect')) {
    return message.reply(noPermEmbed("You can't move members to a channel you can't connect to."));
  }

  if (voiceChannel.userLimit && voiceChannel.userLimit > 0 &&
      voiceChannel.members.size >= voiceChannel.userLimit &&
      !execDestPerms.has('MoveMembers') &&
      !message.member.permissions.has('Administrator')) {
    return message.reply(warnEmbed(
      `<a:Warning:1383779546033160212>  Channel Full`,
      "```Destination voice channel is full.```"
    ));
  }

  const me = message.guild.members.me;
  const botDestPerms = voiceChannel.permissionsFor(me);
  if (!botDestPerms?.has('ViewChannel') ||
      !botDestPerms?.has('Connect') ||
      !botDestPerms?.has('MoveMembers')) {
    return message.reply(warnEmbed(
      `<a:Warning:1383779546033160212>  Bot Missing Permissions`,
      "```I need View Channel, Connect, and Move Members in the destination.```"
    ));
  }

  try {
    await member.voice.setChannel(voiceChannel);

    // ✅ reply to executor
    await message.reply({
      embeds: [{
        title: `<a:1_:1387144236826366102> 𝗠𝗲𝗺𝗯𝗲𝗿 𝗠𝗼𝘃𝗲𝗱`,
        description: `${member} moved to **${voiceChannel.name}** by ${message.member}`,
        color: 0x2f3136, footer, timestamp: new Date()
      }]
    });

    const config = await getConfig(message.guild.id);
    const logChannel = config?.moveLogChannelId
      ? message.guild.channels.cache.get(config.moveLogChannelId)
      : null;

    // 📣 NOTICE واحد فـ Text-in-Voice ديال VC القديم أو fallback
    const noticeEmbed = {
      author: { name: "ɢᴏᴛ ᴀʟᴛ ғ4 • Move Notice", icon_url: iconUrl },
      thumbnail: { url: member.user.displayAvatarURL({ dynamic: true }) },
      description: `**Member:** ${member}\n**Moved To:** ${voiceChannel}\n**Time:** <t:${Math.floor(Date.now() / 1000)}:R>`,
      color: 0x2f3136, footer, timestamp: new Date()
    };

    let sent = false;
    if (sourceVC?.isTextBased?.()) {
      try { await sourceVC.send({ embeds: [noticeEmbed] }); sent = true; } catch {}
    }

    if (!sent && sourceVC) {
      const fallback = pickAnnouncementChannel(message.guild, sourceVC, logChannel);
      if (fallback?.isTextBased?.()) {
        try { await fallback.send({ embeds: [noticeEmbed] }); } catch {}
      }
    }

    // logs channel
    if (logChannel && logChannel.isTextBased?.()) {
      await logChannel.send({
        embeds: [{
          author: { name: "ɢᴏᴛ ᴀʟᴛ ғ4 • Move Logs", icon_url: iconUrl },
          thumbnail: { url: member.user.displayAvatarURL({ dynamic: true }) },
          fields: [
            {
              name: "➥ Member Moved",
              value: `**User :** ${member}\n**Tag :** \`${member.user.tag}\`\n**ID :** \`${member.id}\``
            },
            {
              name: "➥ Moved By",
              value: `**Staff :** ${message.member}\n**Tag :** \`${message.author.tag}\`\n**ID :** \`${message.author.id}\``
            },
            {
              name: "➥ Move Info",
              value: `**From :** ${sourceVC ?? '`Unknown/Disconnected`'}\n**To :** ${voiceChannel}\n**Time :** <t:${Math.floor(Date.now() / 1000)}:R>`
            },
            {
              name: "➥ Account Info",
              value: `**Account Created :** <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`
            }
          ],
          footer, color: 0x2f3136, timestamp: new Date()
        }]
      });
    } else {
      await message.reply({
        embeds: [{
          title: `📛 Move Log Channel not set.`,
          description: "Use `/setup set_logs_move` to define a move log channel.",
          color: 0x2f3136, footer, timestamp: new Date()
        }]
      });
    }

  } catch (err) {
    return message.reply({
      embeds: [{
        title: `<a:Warning:1383779546033160212>   Move Error`,
        description: "An error occurred while moving the member.",
        color: 0x2f3136, footer, timestamp: new Date()
      }]
    });
  }
}


  });
};
