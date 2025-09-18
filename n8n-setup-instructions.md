# N8N Job Scraper Workflow Setup

This document provides instructions for setting up the n8n workflow to scrape Indeed jobs and send alerts to users.

## Prerequisites

1. **Install n8n**: Follow the [official installation guide](https://docs.n8n.io/getting-started/installation/)
2. **Start your backend server**: Make sure the SafeJobs Alert backend is running on `http://localhost:3000`
3. **Configure Telegram Bot**: Ensure your `.env` file has valid `TELEGRAM_BOT_TOKEN`

## Workflow Overview

The workflow performs these steps:
1. **Schedule Trigger**: Runs every hour
2. **Scrape Indeed**: Fetches latest job listings from Indeed India
3. **Parse Jobs**: Extracts job details from HTML using Cheerio
4. **Get User Alerts**: Fetches active user preferences from backend
5. **Filter Matches**: Matches jobs against user criteria (title, location, keywords, experience)
6. **Send Alerts**: Sends matching jobs to users via Telegram

## Setup Steps

### 1. Import the Workflow

1. Open n8n in your browser (usually `http://localhost:5678`)
2. Click "New Workflow" or import existing
3. Import the `n8n-job-scraper-workflow.json` file

### 2. Install Required Nodes

The workflow uses these nodes (should be available by default):
- Schedule Trigger
- HTTP Request
- Function

If Cheerio is not available, you may need to install it in n8n's environment.

### 3. Configure the Workflow

#### HTTP Request Node (Scrape Indeed)
- **URL**: `https://in.indeed.com/jobs?q=&l=&sort=date`
- **Method**: GET
- **Options**: Default

*Note*: This scrapes general jobs. For better results, you can modify the URL with specific search parameters.

#### Parse Jobs Function Node
The code uses Cheerio to parse Indeed's HTML. If Indeed changes their structure, update the selectors accordingly.

#### Get User Alerts HTTP Request
- **URL**: `http://localhost:3000/api/job-alerts`
- **Method**: GET

#### Filter Matches Function
The filtering logic:
- Job title match: +3 points
- Location match: +2 points
- Keywords match: +1 per keyword
- Experience match: +1 point
- Minimum threshold: 2 points to send alert

#### Send Alert HTTP Request
- **URL**: `http://localhost:3000/api/send-job-alert`
- **Method**: POST
- **Body**: JSON with `chatId` and `jobData`

### 4. Test the Workflow

1. **Manual Test**: Click "Execute Workflow" to test once
2. **Check Logs**: Monitor n8n logs for errors
3. **Verify Backend**: Check backend console for API calls
4. **Test Telegram**: Ensure alerts are sent to users

### 5. Activate the Workflow

1. Click "Activate" to enable the schedule
2. The workflow will run every hour automatically

## Limitations & Improvements

### Current Limitations
- **HR Contact Info**: Indeed job listings don't typically include HR email/phone. This would require scraping individual job pages or using Indeed's API (paid).
- **Experience Parsing**: Basic text matching for experience requirements.
- **Geographic Focus**: Currently set to India (in.indeed.com). Change domain for other regions.
- **Rate Limiting**: Indeed may block frequent scraping. Consider adding delays.

### Enhancement Ideas
1. **Indeed API Integration**: Use official Indeed API for better data access
2. **Multiple Job Sites**: Add parallel scraping for LinkedIn, Naukri, etc.
3. **Advanced Filtering**: Use NLP for better job matching
4. **Duplicate Prevention**: Track sent jobs (though user requested allowing reposts)
5. **Job Page Scraping**: Visit individual job URLs for complete details
6. **Error Handling**: Add retry logic and notifications for failures

## Troubleshooting

### Common Issues
1. **Backend Connection**: Ensure backend is running on port 3000
2. **CORS Issues**: The backend allows all origins, but check if needed
3. **Indeed Blocking**: If scraping fails, Indeed may be blocking requests
4. **Telegram Errors**: Check bot token and user chat IDs

### Debug Steps
1. Test each node individually
2. Check n8n execution logs
3. Monitor backend console for API calls
4. Use browser dev tools to inspect Indeed HTML structure

## Security Notes

- The workflow runs locally, so data stays within your network
- Be mindful of Indeed's terms of service regarding scraping
- Consider rate limiting to avoid being blocked
- Store sensitive data securely (API keys, tokens)

## Next Steps

1. Test thoroughly with sample data
2. Monitor performance and error rates
3. Add logging and monitoring
4. Consider scaling to multiple job sites
5. Implement user feedback mechanisms

For questions or issues, check the backend logs and n8n workflow execution details.
