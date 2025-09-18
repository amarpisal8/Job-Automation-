const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const TelegramService = require('./telegramBot');
const db = require('./db');
const config = require('./config');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || config.PORT || 3001;

// Initialize Telegram Bot
const telegramBot = new TelegramService();

// Middleware
app.use(cors({ origin: '*', methods: ['GET','POST','DELETE','OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.options('*', cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Basic request logging for diagnostics
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Simple sanitizer to trim strings and prevent basic injection
function sanitizeString(value) {
    if (typeof value !== 'string') return value;
    return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function validateJobAlertPayload(req, res, next) {
    const body = req.body || {};
    const required = ['jobTitle', 'location', 'telegramId'];

    // Sanitize and normalize
    body.jobTitle = sanitizeString(body.jobTitle || '');
    body.location = sanitizeString(body.location || '');
    body.experience = sanitizeString(body.experience || '');
    body.keywords = sanitizeString(body.keywords || '');
    body.telegramId = sanitizeString(String(body.telegramId || ''));
    body.qualifications = Array.isArray(body.qualifications)
        ? body.qualifications.map(sanitizeString).filter(Boolean)
        : [];

    // Validate required
    const missing = required.filter((k) => !body[k]);
    if (missing.length) {
        return res.status(400).json({ success: false, message: `Missing required: ${missing.join(', ')}` });
    }

    // Basic Telegram chat ID check (digits only, up to 15 digits)
    if (!/^\d{5,15}$/.test(body.telegramId)) {
        return res.status(400).json({ success: false, message: 'Invalid Telegram Chat ID' });
    }

    req.body = body;
    next();
}

// Very simple in-memory rate limiter per IP
const rateWindowMs = 60 * 1000; // 1 minute
const rateMax = 20; // 20 requests/minute
const ipHits = new Map();

function rateLimit(req, res, next) {
    const now = Date.now();
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
    const windowStart = now - rateWindowMs;
    const hits = (ipHits.get(ip) || []).filter((t) => t > windowStart);
    hits.push(now);
    ipHits.set(ip, hits);
    if (hits.length > rateMax) {
        return res.status(429).json({ success: false, message: 'Too many requests, slow down.' });
    }
    next();
}

// Serve static files from parent directory (frontend)
app.use(express.static(path.join(__dirname, '..')));

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// API Routes
app.options('/api/job-alert', (req, res) => {
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    return res.sendStatus(204);
});

app.post('/api/job-alert', rateLimit, validateJobAlertPayload, async (req, res) => {
    try {
        const { jobTitle, location, experience, keywords, telegramId, qualifications } = req.body;
        
        // Basic validation
        if (!jobTitle || !location || !telegramId) {
            return res.status(400).json({
                success: false,
                message: 'Job Title, Location, and Telegram ID are required'
            });
        }

        // Save to database
        const jobAlert = {
            id: Date.now().toString(),
            jobTitle,
            location,
            experience: experience || '',
            keywords: keywords || '',
            telegramId,
            qualifications: qualifications || [],
            createdAt: new Date().toISOString(),
            isActive: true
        };

        console.log('New job alert created:', jobAlert);

        db.read();
        db.data.alerts.push(jobAlert);
        db.write();

        // Send confirmation to Telegram
        if (telegramBot.isBotConnected()) {
            await telegramBot.sendAlertConfirmation(telegramId, jobAlert);
            // Extra success notification as requested
            await telegramBot.sendMessage(telegramId, 'Request Successfull ✅');
        }

        // TODO: Start job monitoring

        res.json({
            success: true,
            message: 'Job alert created successfully!',
            data: { id: jobAlert.id }
        });

    } catch (error) {
        console.error('Error creating job alert:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

app.get('/api/job-alerts', (req, res) => {
    db.read();
    const alerts = db.data.alerts || [];
    res.json({ success: true, data: alerts });
});

app.delete('/api/job-alert/:id', (req, res) => {
    const { id } = req.params;
    db.read();
    const before = db.data.alerts.length;
    db.data.alerts = db.data.alerts.filter(a => a.id !== id);
    db.write();
    const removed = before !== db.data.alerts.length;
    res.json({ success: removed, message: removed ? 'Job alert deleted successfully' : 'Alert not found' });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    const botInfo = telegramBot.getBotInfo();
    res.json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString(),
        telegram: botInfo
    });
});

// Simple ping for diagnostics
app.get('/api/ping', (req, res) => {
    res.type('text/plain').send('pong');
});

// Test Telegram endpoint
app.post('/api/test-telegram', async (req, res) => {
    try {
        const { chatId, message } = req.body;

        if (!chatId || !message) {
            return res.status(400).json({
                success: false,
                message: 'Chat ID and message are required'
            });
        }

        const sent = await telegramBot.sendMessage(chatId, message);

        res.json({
            success: sent,
            message: sent ? 'Message sent successfully' : 'Failed to send message'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error sending test message'
        });
    }
});

// Send Job Alert endpoint (for n8n workflow)
app.post('/api/send-job-alert', async (req, res) => {
    try {
        const { chatId, jobData } = req.body;

        if (!chatId || !jobData) {
            return res.status(400).json({
                success: false,
                message: 'Chat ID and job data are required'
            });
        }

        // Validate jobData structure
        const requiredFields = ['title', 'company', 'location', 'url'];
        const missing = requiredFields.filter(field => !jobData[field]);
        if (missing.length > 0) {
            return res.status(400).json({
                success: false,
                message: `Missing required job fields: ${missing.join(', ')}`
            });
        }

        const sent = await telegramBot.sendJobAlert(chatId, jobData);

        res.json({
            success: sent,
            message: sent ? 'Job alert sent successfully' : 'Failed to send job alert'
        });
    } catch (error) {
        console.error('Error sending job alert:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: 'Something went wrong!'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 SafeJobs Alert Server running on port ${PORT}`);
    console.log(`📱 Frontend: http://localhost:${PORT}`);
    console.log(`🔗 API: http://localhost:${PORT}/api`);
    console.log(`🤖 Telegram Bot: ${telegramBot.isBotConnected() ? 'Connected' : 'Not connected'}`);
});

module.exports = app;
