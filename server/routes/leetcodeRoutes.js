const express = require('express');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const {
    getAnalytics,
    initiateVerification,
    verifyLeetCode,
    cancelVerification,
    dismissResetNotice,
    unlinkLeetCode,
} = require('../controllers/leetcodeController');
const { protect } = require('../middleware/auth');

const router = express.Router();

const initiateVerificationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    skipFailedRequests: true,
    requestWasSuccessful: (_req, res) => !res.locals?.leetcodeUserNotFound,
    keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip),
    message: {
        success: false,
        error: 'Too many verification attempts. Please wait a few minutes and try again.',
    },
    standardHeaders: true,
    legacyHeaders: false,
});

router.use(protect);

router.get('/analytics', getAnalytics);
router.post('/initiate-verification', initiateVerificationLimiter, initiateVerification);
router.post('/verify', verifyLeetCode);
router.post('/cancel-verification', cancelVerification);
router.post('/dismiss-reset-notice', dismissResetNotice);
router.post('/unlink', unlinkLeetCode);

module.exports = router;
