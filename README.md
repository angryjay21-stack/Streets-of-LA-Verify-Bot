# Streets of LA Verify Bot

A premium blue-and-purple Discord verification bot built for GitHub and Railway.

## What it does

- Posts one permanent verification panel in your selected channel.
- Uses the Streets of LA background as the large image.
- Uses the Streets of LA logo in the top-right.
- Keeps the wording from your example, with TTKRZ V2 replaced by Streets of LA.
- Gives members the configured verified role when they press the button.
- Replies privately so the verification channel stays clean.
- Checks for an existing verification panel after a restart to avoid duplicates.

## Discord setup

1. Create or open your Discord application in the Discord Developer Portal.
2. Open **Bot**.
3. Enable **Server Members Intent**.
4. Invite the bot with these permissions:
   - View Channels
   - Send Messages
   - Embed Links
   - Attach Files
   - Read Message History
   - Manage Roles
5. In your Discord server's role settings, drag the bot's role above the verified role.
6. Copy the verification channel ID and verified role ID using Discord Developer Mode.

## GitHub and Railway

Upload every file from this ZIP directly into the root of one GitHub repository. The ZIP is flat and contains no folders inside folders.

Create a Railway project from the GitHub repository and add:

```env
DISCORD_TOKEN=your_discord_bot_token
VERIFY_CHANNEL_ID=your_verification_channel_id
VERIFIED_ROLE_ID=your_verified_role_id
```

Railway runs the bot with `npm start`.

Never upload your real token to GitHub.

## Button color

Discord only provides preset button colors. The bot uses Discord's blue primary button, combined with the purple embed and blue-purple artwork for the closest clean neon look.
