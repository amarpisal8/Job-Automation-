# SafeJobs Alert Backend

Backend server for SafeJobs Alert - A job notification system with Telegram integration.

## Features

- ✅ Express.js REST API
- ✅ Telegram Bot Integration
- ✅ Job Alert Management
- ✅ CORS enabled for frontend
- ✅ Error handling
- ✅ Health check endpoints

## Setup

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Configure Environment
Copy `config.example.js` to `.env` and update the values:

```bash
# Create .env file
cp config.example.js .env
```

Update the following in `.env`:
- `TELEGRAM_BOT_TOKEN` - Your Telegram Bot Token from @BotFather
- `TELEGRAM_CHAT_ID` - Your Telegram Chat ID
- `PORT` - Server port (default: 3000)

### 3. Get Telegram Bot Token

1. Message @BotFather on Telegram
2. Send `/newbot`
3. Choose a name and username for your bot
4. Copy the token and add it to `.env`

### 4. Get Your Chat ID

1. Message your bot on Telegram
2. Visit: `https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getUpdates`
3. Find your chat ID in the response
4. Add it to `.env`

### 5. Run the Server

```bash
# Development mode
npm run dev

# Production mode
npm start
```

## API Endpoints

### Job Alerts
- `POST /api/job-alert` - Create new job alert
- `GET /api/job-alerts` - Get all job alerts
- `DELETE /api/job-alert/:id` - Delete job alert

### System
- `GET /api/health` - Health check with bot status
- `POST /api/test-telegram` - Test Telegram message

## Telegram Bot Commands

- `/start` - Welcome message
- `/help` - Help and instructions
- `/status` - Check active alerts
- `/settings` - Manage preferences

## Project Structure

```
backend/
├── index.js              # Main server file
├── telegramBot.js        # Telegram bot service
├── config.example.js     # Configuration template
├── package.json          # Dependencies
└── README.md            # This file
```

## Development

The server runs on `http://localhost:3000` by default.

Frontend is served from the parent directory, so you can access it at:
- `http://localhost:3000` - Frontend
- `http://localhost:3000/api` - API endpoints

## Next Steps

- [ ] Database integration (lowdb)
- [ ] Job scraping functionality
- [ ] n8n workflow integration
- [ ] User authentication
- [ ] Job matching algorithm

## Author

**Amar Pisal** - SafeJobs Alert System
