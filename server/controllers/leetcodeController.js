const axios = require('axios');
const User = require('../models/User');
const crypto = require('crypto');

const VERIFICATION_TTL_MS = 30 * 60 * 1000; // 30 minutes
const verifyingUsers = new Set();

function escapeRegex(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildExactCaseInsensitiveRegex(username) {
    return new RegExp(`^${escapeRegex(username)}$`, 'i');
}

// @desc    Initiate LeetCode Verification - Generate code for user to add to bio
// @route   POST /api/v1/leetcode/initiate-verification
// @access  Private
const initiateVerification = async (req, res) => {
    try {
        const rawUsername = req.body?.username;
        const username = typeof rawUsername === 'string' ? rawUsername.trim() : '';

        if (!username || username.length > 64) {
            return res.status(400).json({ success: false, error: 'Valid LeetCode username is required' });
        }

        const existingUser = await User.findById(req.user.id).select('leetcodeVerified');
        if (!existingUser) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }
        if (existingUser.leetcodeVerified === true) {
            return res.status(400).json({
                success: false,
                error: 'LeetCode account is already verified. Unlink first to link a different account.',
            });
        }

        // Check if username exists on LeetCode
        const checkQuery = `
        query getUserProfile($username: String!) {
            matchedUser(username: $username) {
                username
                profile {
                    aboutMe
                }
            }
        }`;

        const lcResponse = await axios.post('https://leetcode.com/graphql', {
            query: checkQuery,
            variables: { username },
        });

        const matchedUser = lcResponse.data?.data?.matchedUser;
        if (!matchedUser) {
            res.locals.leetcodeUserNotFound = true;
            return res.status(404).json({ success: false, error: 'LeetCode username not found' });
        }

        const canonicalUsername = matchedUser.username || username;
        const verificationCode = 'PS-' + crypto.randomBytes(4).toString('hex');
        const expiryTime = new Date(Date.now() + VERIFICATION_TTL_MS);

        // Save pending fields only (never set leetcodeUsername or leetcodeVerified before verification)
        await User.findByIdAndUpdate(req.user.id, {
            $set: {
                leetcodePendingUsername: canonicalUsername,
                leetcodeVerificationCode: verificationCode,
                leetcodeVerificationExpiry: expiryTime,
                leetcodeResetNotice: false,
            },
        });

        res.status(200).json({
            success: true,
            verificationCode,
            expiresAt: expiryTime,
            username: canonicalUsername,
        });
    } catch (error) {
        console.error('Initiate verification error:', error.message);
        res.status(500).json({ success: false, error: 'Server Error' });
    }
};

// @desc    Verify LeetCode by checking display name for verification code
// @route   POST /api/v1/leetcode/verify
// @access  Private
const verifyLeetCode = async (req, res) => {
    const userId = String(req.user.id);
    if (verifyingUsers.has(userId)) {
        return res.status(409).json({
            success: false,
            error: 'Verification is already in progress. Please wait a moment.',
        });
    }

    verifyingUsers.add(userId);
    try {
        const user = await User.findById(req.user.id).select(
            '+leetcodePendingUsername +leetcodeVerificationCode +leetcodeVerificationExpiry'
        );

        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        if (user.leetcodeVerified === true) {
            return res.status(400).json({
                success: false,
                error: 'LeetCode account is already verified.',
            });
        }

        if (
            !user.leetcodePendingUsername ||
            !user.leetcodeVerificationCode ||
            !user.leetcodeVerificationExpiry
        ) {
            return res.status(400).json({
                success: false,
                error: 'No pending verification found. Start linking again.',
            });
        }

        if (Date.now() > new Date(user.leetcodeVerificationExpiry).getTime()) {
            return res.status(400).json({
                success: false,
                error: 'Verification code expired. Start linking again.',
            });
        }

        const pendingUsername = user.leetcodePendingUsername;
        const pendingCode = user.leetcodeVerificationCode;

        // Enforce verified-username uniqueness (case-insensitive exact match, escaped)
        const existingOwner = await User.findOne({
            _id: { $ne: req.user.id },
            leetcodeVerified: true,
            leetcodeUsername: { $regex: buildExactCaseInsensitiveRegex(pendingUsername) },
        }).select('_id');

        if (existingOwner) {
            return res.status(409).json({
                success: false,
                error: 'This LeetCode username is already verified by another account.',
            });
        }

        // Fetch LeetCode profile - check canonical username and realName (Display Name)
        const profileQuery = `
        query getUserProfile($username: String!) {
            matchedUser(username: $username) {
                username
                profile {
                    realName
                }
            }
        }`;

        const lcResponse = await axios.post('https://leetcode.com/graphql', {
            query: profileQuery,
            variables: { username: pendingUsername },
        });

        const matchedUser = lcResponse.data?.data?.matchedUser;
        if (!matchedUser) {
            return res.status(404).json({
                success: false,
                error: 'LeetCode username not found. Please start verification again.',
            });
        }

        const canonicalUsername = matchedUser.username || pendingUsername;
        const displayName = matchedUser.profile?.realName || '';

        if (!displayName.includes(pendingCode)) {
            return res.status(400).json({
                success: false,
                error: `Verification code "${pendingCode}" not found in your LeetCode Display Name. Please add it temporarily and try again.`,
            });
        }

        // Re-check uniqueness against LeetCode's canonical username casing
        const canonicalOwner = await User.findOne({
            _id: { $ne: req.user.id },
            leetcodeVerified: true,
            leetcodeUsername: { $regex: buildExactCaseInsensitiveRegex(canonicalUsername) },
        }).select('_id');

        if (canonicalOwner) {
            return res.status(409).json({
                success: false,
                error: 'This LeetCode username is already verified by another account.',
            });
        }

        // Single atomic conditional update guarding against concurrent verify or changed pending state
        const updatedUser = await User.findOneAndUpdate(
            {
                _id: req.user.id,
                leetcodePendingUsername: pendingUsername,
                leetcodeVerificationCode: pendingCode,
                leetcodeVerified: { $ne: true },
            },
            {
                $set: {
                    leetcodeUsername: canonicalUsername,
                    leetcodeVerified: true,
                    leetcodePendingUsername: null,
                    leetcodeVerificationCode: null,
                    leetcodeVerificationExpiry: null,
                    leetcodeResetNotice: false,
                },
            },
            { new: true }
        );

        if (!updatedUser) {
            return res.status(409).json({
                success: false,
                error: 'Verification state changed or was already completed. Please refresh and try again.',
            });
        }

        res.status(200).json({
            success: true,
            message: 'LeetCode account verified successfully!',
            username: updatedUser.leetcodeUsername,
        });
    } catch (error) {
        console.error('Verify LeetCode error:', error.message);
        res.status(500).json({ success: false, error: 'Server Error' });
    } finally {
        verifyingUsers.delete(userId);
    }
};

// @desc    Cancel pending LeetCode verification
// @route   POST /api/v1/leetcode/cancel-verification
// @access  Private
const cancelVerification = async (req, res) => {
    try {
        await User.findByIdAndUpdate(req.user.id, {
            $set: {
                leetcodePendingUsername: null,
                leetcodeVerificationCode: null,
                leetcodeVerificationExpiry: null,
            },
        });
        res.status(200).json({ success: true, message: 'Pending LeetCode verification cancelled' });
    } catch {
        res.status(500).json({ success: false, error: 'Server Error' });
    }
};

// @desc    Dismiss one-time migration reset notice
// @route   POST /api/v1/leetcode/dismiss-reset-notice
// @access  Private
const dismissResetNotice = async (req, res) => {
    try {
        await User.findByIdAndUpdate(req.user.id, {
            $set: { leetcodeResetNotice: false },
        });
        res.status(200).json({ success: true });
    } catch {
        res.status(500).json({ success: false, error: 'Server Error' });
    }
};

// @desc    Unlink LeetCode (for changing accounts)
// @route   POST /api/v1/leetcode/unlink
// @access  Private
const unlinkLeetCode = async (req, res) => {
    try {
        await User.findByIdAndUpdate(req.user.id, {
            $set: {
                leetcodeUsername: null,
                leetcodeVerified: false,
                leetcodePendingUsername: null,
                leetcodeVerificationCode: null,
                leetcodeVerificationExpiry: null,
                leetcodeResetNotice: false,
            },
        });
        res.status(200).json({ success: true, message: 'LeetCode account unlinked' });
    } catch {
        res.status(500).json({ success: false, error: 'Server Error' });
    }
};

// @desc    Get LeetCode Analytics
// @route   GET /api/v1/leetcode/analytics
// @access  Private
const getAnalytics = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('leetcodeUsername leetcodeVerified');
        if (!user || user.leetcodeVerified !== true || !user.leetcodeUsername) {
            return res.status(400).json({ success: false, error: 'LeetCode username not linked' });
        }

        const username = user.leetcodeUsername;

        // 1. Fetch Basic Stats & Tag Stats
        const statsQuery = `
        query userStats($username: String!) {
            matchedUser(username: $username) {
                username
                submitStats: submitStatsGlobal {
                    acSubmissionNum {
                        difficulty
                        count
                        submissions
                    }
                }
                submissionCalendar
                tagProblemCounts {
                    advanced { tagName tagSlug problemsSolved }
                    intermediate { tagName tagSlug problemsSolved }
                    fundamental { tagName tagSlug problemsSolved }
                }
            }
        }
        `;

        const response = await axios.post('https://leetcode.com/graphql', {
            query: statsQuery,
            variables: { username }
        });

        if (!response.data.data.matchedUser) {
            return res.status(404).json({ success: false, error: 'User not found on LeetCode' });
        }

        const data = response.data.data.matchedUser;
        const allTags = [
            ...data.tagProblemCounts.fundamental,
            ...data.tagProblemCounts.intermediate,
            ...data.tagProblemCounts.advanced
        ];

        // 2. Analyze Topics (Scale 0-10)
        // Simple logic: < 5 solved = Weak, 5-15 = Average, > 15 = Strong
        // Scaled to 10: min(10, count * 0.7)
        const analyzedTags = allTags.map(tag => {
            let score = Math.min(10, Math.round(tag.problemsSolved * 0.5)); // Heuristic
            if (tag.problemsSolved === 0) score = 1;
            return {
                ...tag,
                score,
                status: score < 5 ? 'Weak' : score > 7 ? 'Strong' : 'Average' // Changed < 4 to < 5 as requested
            };
        }).sort((a, b) => a.score - b.score);

        const weakAreas = analyzedTags.filter(t => t.status === 'Weak'); // Removed slice to show all
        const strongAreas = analyzedTags.filter(t => t.status === 'Strong');

        // 3. Get Recommendations for top 3 Weak Areas
        let recommendations = [];
        for (const area of weakAreas.slice(0, 3)) {
            const recs = await fetchRecommendations(area.tagSlug);
            recommendations.push({
                topic: area.tagName,
                problems: recs
            });
        }

        const stats = data.submitStats.acSubmissionNum;
        const totalSolved = {
            all: stats.find(s => s.difficulty === 'All')?.count || 0,
            easy: stats.find(s => s.difficulty === 'Easy')?.count || 0,
            medium: stats.find(s => s.difficulty === 'Medium')?.count || 0,
            hard: stats.find(s => s.difficulty === 'Hard')?.count || 0,
        };

        // 4. Process Submission History (Last 30 Days)
        let submissionHistory = [];
        try {
            const calendar = JSON.parse(data.submissionCalendar || '{}');
            const now = new Date();
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(now.getDate() - 30);

            // Initialize last 30 days with 0
            for (let d = new Date(thirtyDaysAgo); d <= now; d.setDate(d.getDate() + 1)) {
                const dateStr = d.toISOString().split('T')[0];
                submissionHistory.push({ date: dateStr, count: 0 });
            }

            // Fill with actual data
            Object.entries(calendar).forEach(([timestamp, count]) => {
                const date = new Date(parseInt(timestamp) * 1000);
                if (date >= thirtyDaysAgo) {
                    const dateStr = date.toISOString().split('T')[0];
                    const entry = submissionHistory.find(h => h.date === dateStr);
                    if (entry) entry.count = count;
                }
            });
        } catch (e) {
            console.error("Error parsing submission calendar", e);
        }

        res.status(200).json({
            success: true,
            data: {
                username: data.username,
                totalSolved,
                analyzedTags,
                weakAreas,
                strongAreas,
                recommendations,
                submissionHistory
            }
        });

    } catch (error) {
        console.error("LeetCode Analytics Error:", error.message);
        res.status(500).json({ success: false, error: 'Server Error' });
    }
};

// Helper: Fetch problems for a tag
// Using LeetCode's problemsetQuestionList query
async function fetchRecommendations(tagSlug) {
    const query = `
    query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
        problemsetQuestionList: questionList(
            categorySlug: $categorySlug
            limit: $limit
            skip: $skip
            filters: $filters
        ) {
            data {
                title
                titleSlug
                difficulty
                topicTags { name slug }
            }
        }
    }
    `;

    try {
        const response = await axios.post('https://leetcode.com/graphql', {
            query: query,
            variables: {
                categorySlug: "",
                limit: 50,
                skip: 0,
                filters: {
                    tags: [tagSlug],
                }
            }
        });

        // Filter out premium if we could check, for now just take top 3
        const allProblems = response.data.data.problemsetQuestionList?.data || [];
        const result = [];

        // Helper to find first problem of difficulty not already in result
        const addProblem = (diff) => {
            const prob = allProblems.find(p => p.difficulty === diff && !result.some(r => r.titleSlug === p.titleSlug));
            if (prob) result.push(prob);
        };

        addProblem('Easy');
        addProblem('Medium');
        addProblem('Hard');

        // Fallback: If we couldn't find one of each, fill with whatever is available to reach 3
        if (result.length < 3) {
            const remaining = allProblems.filter(p => !result.some(r => r.titleSlug === p.titleSlug)).slice(0, 3 - result.length);
            result.push(...remaining);
        }

        return result;
    } catch (err) {
        console.error(`Failed to fetch recs for ${tagSlug}`, err.message);
        return [];
    }
}

module.exports = {
    getAnalytics,
    initiateVerification,
    verifyLeetCode,
    cancelVerification,
    dismissResetNotice,
    unlinkLeetCode,
};
