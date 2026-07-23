'use strict';

const http = require('node:http');
const {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  Client,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
  PermissionFlagsBits,
} = require('discord.js');

const requiredVariables = [
  'DISCORD_TOKEN',
  'VERIFY_CHANNEL_ID',
  'VERIFIED_ROLE_ID',
];

const missingVariables = requiredVariables.filter((name) => !process.env[name]);

if (missingVariables.length > 0) {
  console.error(`Missing required Railway variable(s): ${missingVariables.join(', ')}`);
  process.exit(1);
}

const VERIFY_BUTTON_ID = '333_pvp_verify';
const VERIFY_MESSAGE_MARKER = '333 PVP VERIFICATION';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

function buildVerifyMessage() {
  const banner = new AttachmentBuilder('./333-verify-banner.png', {
    name: '333-verify-banner.png',
  });

  const logo = new AttachmentBuilder('./333-logo.png', {
    name: '333-logo.png',
  });

  const embed = new EmbedBuilder()
    .setColor(0xff1111)
    .setAuthor({
      name: '333 PVP • SECURE ACCESS',
      iconURL: 'attachment://333-logo.png',
    })
    .setTitle('🔐 333 PVP VERIFICATION')
    .setDescription(
      [
        '**Verify your account to unlock 333 PVP.**',
        '',
        '> 333 PVP is a competitive PVP city built around action, pressure, and reputation.',
        '',
        '✅ Press the button below to receive access.',
        '📖 Make sure you have read the server rules.',
        '🎮 Once verified, you can continue into the city.',
        '',
        '**One click. Full access. Welcome to 333.**',
      ].join('\n')
    )
    .setThumbnail('attachment://333-logo.png')
    .setImage('attachment://333-verify-banner.png')
    .setFooter({
      text: '333 PVP • SECURE VERIFICATION SYSTEM',
      iconURL: 'attachment://333-logo.png',
    })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(VERIFY_BUTTON_ID)
      .setLabel('Verify for 333 PVP')
      .setEmoji('✅')
      .setStyle(ButtonStyle.Danger)
  );

  return {
    content: [
      '**WELCOME TO 333 PVP**',
      'Press the verification button below to unlock the server.',
    ].join('\n'),
    embeds: [embed],
    components: [row],
    files: [banner, logo],
  };
}

async function ensureVerifyMessage() {
  const channel = await client.channels.fetch(process.env.VERIFY_CHANNEL_ID);

  if (!channel || !channel.isTextBased()) {
    throw new Error('VERIFY_CHANNEL_ID does not point to a text-based channel.');
  }

  const recentMessages = await channel.messages.fetch({ limit: 50 });

  const existingMessage = recentMessages.find((message) => {
    if (message.author.id !== client.user.id) return false;

    const hasMarker = message.embeds.some(
      (embed) => embed.title === VERIFY_MESSAGE_MARKER ||
        embed.title === '🔐 333 PVP VERIFICATION'
    );

    const hasButton = message.components.some((row) =>
      row.components.some((component) => component.customId === VERIFY_BUTTON_ID)
    );

    return hasMarker && hasButton;
  });

  if (existingMessage) {
    console.log(`Verification panel already exists: ${existingMessage.id}`);
    return;
  }

  const sentMessage = await channel.send(buildVerifyMessage());
  console.log(`Posted 333 PVP verification panel: ${sentMessage.id}`);
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`333 PVP Verify Bot is online as ${readyClient.user.tag}`);

  readyClient.user.setPresence({
    activities: [{ name: '333 PVP verification' }],
    status: 'online',
  });

  try {
    await ensureVerifyMessage();
  } catch (error) {
    console.error('Failed to create the verification panel:', error);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isButton() || interaction.customId !== VERIFY_BUTTON_ID) {
    return;
  }

  try {
    if (!interaction.inGuild()) {
      await interaction.reply({
        content: 'Verification can only be completed inside the server.',
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    const member = await interaction.guild.members.fetch(interaction.user.id);
    const role = await interaction.guild.roles.fetch(process.env.VERIFIED_ROLE_ID);

    if (!role) {
      await interaction.editReply(
        'The verified role could not be found. Please contact a staff member.'
      );
      return;
    }

    const botMember = interaction.guild.members.me;

    if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
      await interaction.editReply(
        'The bot needs the Manage Roles permission. Please contact a staff member.'
      );
      return;
    }

    if (role.managed) {
      await interaction.editReply(
        'The configured verified role is managed by another integration and cannot be assigned.'
      );
      return;
    }

    if (role.position >= botMember.roles.highest.position) {
      await interaction.editReply(
        'The verified role must be placed below the bot role. Please contact a staff member.'
      );
      return;
    }

    if (member.roles.cache.has(role.id)) {
      await interaction.editReply(
        '✅ You are already verified. Welcome back to **333 PVP**!'
      );
      return;
    }

    await member.roles.add(
      role,
      `Verified through the 333 PVP verification panel by ${interaction.user.tag}`
    );

    await interaction.editReply(
      '✅ **Verification complete!** You now have access to **333 PVP**. Welcome to the city.'
    );

    console.log(
      `Verified ${interaction.user.tag} (${interaction.user.id}) in ${interaction.guild.name}`
    );
  } catch (error) {
    console.error('Verification failed:', error);

    const errorMessage =
      'Something went wrong while verifying you. Please contact a staff member.';

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(errorMessage).catch(() => {});
    } else {
      await interaction.reply({
        content: errorMessage,
        ephemeral: true,
      }).catch(() => {});
    }
  }
});

client.on(Events.Error, (error) => {
  console.error('Discord client error:', error);
});

client.on(Events.Warn, (warning) => {
  console.warn('Discord client warning:', warning);
});

const port = Number(process.env.PORT || 3000);

const server = http.createServer((_request, response) => {
  response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(
    JSON.stringify({
      service: '333-pvp-verify-bot',
      status: client.isReady() ? 'online' : 'starting',
    })
  );
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Health server listening on port ${port}`);
});

client.login(process.env.DISCORD_TOKEN);

function shutdown(signal) {
  console.log(`${signal} received. Shutting down...`);
  server.close();
  client.destroy();
  process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
