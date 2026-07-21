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

const REQUIRED_ENV = [
  'DISCORD_TOKEN',
  'VERIFY_CHANNEL_ID',
  'VERIFIED_ROLE_ID',
];

const missing = REQUIRED_ENV.filter((key) => !process.env[key]);

if (missing.length > 0) {
  console.error(`Missing Railway variable(s): ${missing.join(', ')}`);
  process.exit(1);
}

const VERIFY_BUTTON_ID = 'streets_of_la_verify';
const VERIFY_MESSAGE_MARKER = 'STREETS OF LA VERIFICATION';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
  ],
});

function buildVerifyMessage() {
  const background = new AttachmentBuilder('./verify-background.png', {
    name: 'verify-background.png',
  });

  const logo = new AttachmentBuilder('./streets-logo.png', {
    name: 'streets-logo.png',
  });

  const embed = new EmbedBuilder()
    .setColor(0x6d28d9)
    .setAuthor({
      name: 'STREETS OF LA • VERIFY BOT',
      iconURL: 'attachment://streets-logo.png',
    })
    .setTitle('STREETS OF LA VERIFICATION')
    .setDescription(
      [
        '**Verify to get access to Streets of LA.**',
        '',
        'Click the verify button below to enter the server.',
        'Make sure you have read the rules before loading into the city.',
      ].join('\n')
    )
    .setThumbnail('attachment://streets-logo.png')
    .setImage('attachment://verify-background.png')
    .setFooter({
      text: 'Streets of LA Verification • Secure access for new members',
      iconURL: 'attachment://streets-logo.png',
    })
    .setTimestamp();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(VERIFY_BUTTON_ID)
      .setLabel('Verify')
      .setEmoji('✅')
      .setStyle(ButtonStyle.Primary)
  );

  return {
    content: [
      '**Welcome to Streets of LA.**',
      'Press verify below to unlock the city and get access to the server.',
    ].join('\n'),
    embeds: [embed],
    components: [row],
    files: [background, logo],
  };
}

async function ensureVerifyMessage() {
  const channel = await client.channels.fetch(process.env.VERIFY_CHANNEL_ID);

  if (!channel || !channel.isTextBased()) {
    throw new Error('VERIFY_CHANNEL_ID does not point to a text channel.');
  }

  const recentMessages = await channel.messages.fetch({ limit: 50 });

  const existing = recentMessages.find((message) => {
    if (message.author.id !== client.user.id) return false;

    const hasMarker = message.embeds.some(
      (embed) => embed.title === VERIFY_MESSAGE_MARKER
    );

    const hasButton = message.components.some((row) =>
      row.components.some((component) => component.customId === VERIFY_BUTTON_ID)
    );

    return hasMarker && hasButton;
  });

  if (existing) {
    console.log(`Verification message already exists: ${existing.id}`);
    return;
  }

  const sent = await channel.send(buildVerifyMessage());
  console.log(`Posted verification message: ${sent.id}`);
}

client.once(Events.ClientReady, async (bot) => {
  console.log(`Streets of LA Verify Bot is online as ${bot.user.tag}`);

  try {
    await ensureVerifyMessage();
  } catch (error) {
    console.error('Failed to create the verification message:', error);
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

    const member = await interaction.guild.members.fetch(interaction.user.id);
    const role = await interaction.guild.roles.fetch(process.env.VERIFIED_ROLE_ID);

    if (!role) {
      await interaction.reply({
        content: 'The verified role could not be found. Please contact staff.',
        ephemeral: true,
      });
      return;
    }

    const botMember = interaction.guild.members.me;

    if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
      await interaction.reply({
        content: 'The bot needs the Manage Roles permission. Please contact staff.',
        ephemeral: true,
      });
      return;
    }

    if (role.position >= botMember.roles.highest.position) {
      await interaction.reply({
        content: 'The verified role must be placed below the bot role. Please contact staff.',
        ephemeral: true,
      });
      return;
    }

    if (member.roles.cache.has(role.id)) {
      await interaction.reply({
        content: '✅ You are already verified. Welcome to Streets of LA!',
        ephemeral: true,
      });
      return;
    }

    await member.roles.add(role, 'Verified through the Streets of LA verification button');

    await interaction.reply({
      content: '✅ Verification complete! Welcome to Streets of LA.',
      ephemeral: true,
    });

    console.log(`Verified ${interaction.user.tag} (${interaction.user.id})`);
  } catch (error) {
    console.error('Verification failed:', error);

    const response = {
      content: 'Something went wrong while verifying you. Please contact staff.',
      ephemeral: true,
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(response).catch(() => {});
    } else {
      await interaction.reply(response).catch(() => {});
    }
  }
});

client.on(Events.Error, (error) => {
  console.error('Discord client error:', error);
});

// Railway health endpoint.
const port = Number(process.env.PORT || 3000);
const server = http.createServer((_request, response) => {
  response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(
    client.isReady()
      ? 'Streets of LA Verify Bot is online.'
      : 'Streets of LA Verify Bot is starting.'
  );
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Health server listening on port ${port}`);
});

client.login(process.env.DISCORD_TOKEN);

function shutdown(signal) {
  console.log(`${signal} received. Closing the bot.`);
  server.close();
  client.destroy();
  process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
