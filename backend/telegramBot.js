const TelegramBot = require('node-telegram-bot-api');
const config = require('./config');

class TelegramService {
    constructor() {
        this.bot = null;
        this.isConnected = false;
        this.reconnectDelayMs = 2000; // start at 2s
        this.maxReconnectDelayMs = 60000; // cap at 60s
        this.lastError = null;
        this.init();
    }

    init() {
        try {
            if (!config.TELEGRAM_BOT_TOKEN || config.TELEGRAM_BOT_TOKEN === 'your_telegram_bot_token_here') {
                console.warn('⚠️  Telegram Bot Token not configured. Bot will not start.');
                return;
            }

            this.startPolling();
        } catch (error) {
            console.error('❌ Failed to initialize Telegram Bot:', error.message);
            this.isConnected = false;
            this.lastError = error;
        }
    }

    startPolling() {
        try {
            if (this.bot) {
                try { this.bot.stopPolling(); } catch (_) {}
            }

            this.bot = new TelegramBot(config.TELEGRAM_BOT_TOKEN, { polling: true });
            this.setupEventHandlers();
            this.isConnected = true;
            this.reconnectDelayMs = 2000; // reset backoff
            console.log('🤖 Telegram Bot connected successfully!');
        } catch (err) {
            this.lastError = err;
            console.error('❌ startPolling error:', err?.message || err);
            this.scheduleReconnect();
        }
    }

    scheduleReconnect() {
        this.isConnected = false;
        const delay = this.reconnectDelayMs;
        this.reconnectDelayMs = Math.min(this.reconnectDelayMs * 2, this.maxReconnectDelayMs);
        console.warn(`⏳ Reconnecting to Telegram in ${Math.round(delay/1000)}s...`);
        setTimeout(() => this.startPolling(), delay);
    }

    setupEventHandlers() {
        if (!this.bot) return;

        // Handle /start command
        this.bot.onText(/\/start/, (msg) => {
            const chatId = msg.chat.id;
            const welcomeMessage = `
🎯 *Welcome to SafeJobs Alert Bot!*

I'll help you get instant job notifications based on your preferences.

*Available Commands:*
/start - Show this welcome message
/help - Get help and instructions
/status - Check your active job alerts
/settings - Manage your preferences

*How to get started:*
1. Visit our website to set up your job alert
2. I'll send you notifications when matching jobs are found
3. Use /status to see your active alerts

Happy job hunting! 🚀
            `;
            this.sendMessage(chatId, welcomeMessage, { parse_mode: 'Markdown' });
        });

        // Handle /help command
        this.bot.onText(/\/help/, (msg) => {
            const chatId = msg.chat.id;
            const helpMessage = `
📋 *SafeJobs Alert - Help*

*Setting up Job Alerts:*
1. Go to our website and fill the job alert form
2. Enter your Telegram Chat ID: \`${chatId}\`
3. Choose your job preferences (title, location, etc.)
4. Click "Activate Alert"

*Commands:*
/start - Welcome message
/help - This help message
/status - View active alerts
/settings - Manage preferences

*Need Support?*
Contact: Amar Pisal
            `;
            this.sendMessage(chatId, helpMessage, { parse_mode: 'Markdown' });
        });

        // Handle /status command
        this.bot.onText(/\/status/, (msg) => {
            const chatId = msg.chat.id;
            // TODO: Fetch user's active alerts from database
            const statusMessage = `
📊 *Your Job Alerts Status*

*Active Alerts:* 0
*Last Check:* Never
*Next Check:* In 5 minutes

*Recent Notifications:* None

Use /help for more information.
            `;
            this.sendMessage(chatId, statusMessage, { parse_mode: 'Markdown' });
        });

        // Handle errors
        this.bot.on('error', (error) => {
            this.lastError = error;
            console.error('❌ Telegram Bot Error:', error?.message || error);
        });

        this.bot.on('polling_error', (error) => {
            this.lastError = error;
            console.error('❌ Telegram Bot Polling Error:', error?.message || error);
            this.scheduleReconnect();
        });
    }

    async sendMessage(chatId, message, options = {}) {
        if (!this.bot || !this.isConnected) {
            console.warn('⚠️  Telegram Bot not connected. Cannot send message.');
            return false;
        }

        const maxAttempts = 3;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                await this.bot.sendMessage(chatId, message, options);
                console.log(`✅ Message sent to chat ${chatId}`);
                return true;
            } catch (error) {
                this.lastError = error;
                const isLast = attempt === maxAttempts;
                console.error(`❌ sendMessage attempt ${attempt}/${maxAttempts} failed:`, error?.message || error);
                if (isLast) return false;
                await new Promise(r => setTimeout(r, attempt * 1000)); // linear backoff
            }
        }
        return false;
    }

    async sendJobAlert(chatId, jobData) {
        if (!this.bot || !this.isConnected) {
            console.warn('⚠️  Telegram Bot not connected. Cannot send job alert.');
            return false;
        }

        const jobMessage = `
🎯 *New Job Match Found!*

*Position:* ${jobData.title}
*Company:* ${jobData.company || 'Not specified'}
*Location:* ${jobData.location}
*Experience:* ${jobData.experience || 'Not specified'}
*Salary:* ${jobData.salary || 'Not specified'}

*Description:*
${jobData.description || 'No description available'}

*Apply:* [View Job](${jobData.url})

---
*This job matches your alert criteria.*
        `;

        const options = {
            parse_mode: 'Markdown',
            reply_markup: {
                inline_keyboard: [
                    [
                        { text: '🔗 View Job', url: jobData.url },
                        { text: '❌ Not Interested', callback_data: 'not_interested' }
                    ]
                ]
            }
        };

        return await this.sendMessage(chatId, jobMessage, options);
    }

    async sendAlertConfirmation(chatId, alertData) {
        const confirmationMessage = `
✅ *Job Alert Activated Successfully!*

*Alert Details:*
• *Job Title:* ${alertData.jobTitle}
• *Location:* ${alertData.location}
• *Experience:* ${alertData.experience || 'Any'}
• *Keywords:* ${alertData.keywords || 'None'}
• *Qualifications:* ${alertData.qualifications.length > 0 ? alertData.qualifications.join(', ') : 'None'}

I'll start monitoring for matching jobs and notify you immediately when I find them!

*Commands:*
/status - Check your alerts
/help - Get help
        `;

        return await this.sendMessage(chatId, confirmationMessage, { parse_mode: 'Markdown' });
    }

    async sendError(chatId, errorMessage) {
        const errorMsg = `
❌ *Error*

${errorMessage}

Please try again or contact support if the problem persists.
        `;

        return await this.sendMessage(chatId, errorMsg, { parse_mode: 'Markdown' });
    }

    isBotConnected() {
        return this.isConnected && this.bot !== null;
    }

    getBotInfo() {
        if (!this.bot) return null;
        return {
            isConnected: this.isConnected,
            token: config.TELEGRAM_BOT_TOKEN ? 'Configured' : 'Not configured',
            reconnectDelayMs: this.reconnectDelayMs,
            lastError: this.lastError ? (this.lastError.message || String(this.lastError)) : null
        };
    }
}

module.exports = TelegramService;
