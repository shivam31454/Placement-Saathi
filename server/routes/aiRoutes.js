const express = require('express');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const router = express.Router();
const { generateInterviewResponse, generateChatResponse, generateInsights } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

// Safety limiter for insights endpoint; cached insights are served from DB/memory inside generateInsights
const insightsLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 30,
    keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip),
    message: { success: false, error: "AI insights rate limit reached. Please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
});

// Route for Mock Interview
router.post('/interview', generateInterviewResponse);

// Route for Global Chat
router.post('/chat', generateChatResponse);

// Route for Dashboard Insights (authenticated + per-user safety limit)
router.post('/insights', protect, insightsLimiter, generateInsights);

module.exports = router;
