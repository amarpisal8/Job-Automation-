// Configuration file for SafeJobs Alert Backend
module.exports = {
    // Server Configuration
    PORT: process.env.PORT || 3000,
    NODE_ENV: process.env.NODE_ENV || 'development',
    
    // Telegram Bot Configuration
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || 'your_telegram_bot_token_here',
    TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID || 'your_telegram_chat_id_here',
    
    // Database Configuration
    DB_PATH: process.env.DB_PATH || './data/database.json',
    
    // Job Scraping Configuration
    SCRAPE_INTERVAL: process.env.SCRAPE_INTERVAL || 300000, // 5 minutes
    MAX_JOBS_PER_ALERT: process.env.MAX_JOBS_PER_ALERT || 10,
    
    // API Keys (for job sites)
    LINKEDIN_API_KEY: process.env.LINKEDIN_API_KEY || '',
    INDEED_API_KEY: process.env.INDEED_API_KEY || '',
    
    // Job Sites URLs
    JOB_SITES: {
        LINKEDIN: 'https://www.linkedin.com/jobs/search',
        INDEED: 'https://www.indeed.com/jobs',
        GLASSDOOR: 'https://www.glassdoor.com/Job/jobs.htm'
    }
};
