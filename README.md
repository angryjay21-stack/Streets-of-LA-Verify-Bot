# 333 PVP Verify Bot

A premium Discord verification bot for **333 PVP**, prepared for GitHub and Railway.

## Flat project layout

All files belong directly in the repository root. There are no folders inside folders.

```text
index.js
package.json
railway.json
.env.example
.gitignore
333-verify-banner.png
333-logo.png
README.md
```

## Features

- Posts one permanent verification panel.
- Uses the supplied 333 banner and logo.
- Gives members the configured verified role.
- Replies privately so the verification channel stays clean.
- Detects an existing verification panel after restarts.
- Checks bot permissions and role hierarchy.
- Includes a Railway health endpoint.
- Uses a red premium 333 PVP design.

## Discord setup

1. Open your bot in the Discord Developer Portal.
2. On the **Bot** page, enable **Server Members Intent**.
3. Invite the bot with:
   - View Channels
   - Send Messages
   - Embed Links
   - Attach Files
   - Read Message History
   - Manage Roles
4. In your server role settings, move the bot role above the verified role.
5. Enable Discord Developer Mode.
6. Copy the verification channel ID.
7. Copy the verified role ID.

## GitHub and Railway

Upload every file from this ZIP directly into the root of one GitHub repository.

Create a Railway project from the repository and add:

```env
DISCORD_TOKEN=your_discord_bot_token
VERIFY_CHANNEL_ID=your_verification_channel_id
VERIFIED_ROLE_ID=your_verified_role_id
```

Railway will install the dependencies and run:

```bash
npm start
```

Never upload your real Discord token to GitHub.

## Important

The bot must have **Manage Roles**, and its Discord role must be placed above the verified role.
