const crypto = require('crypto');
const User = require('../models/User');
const {
    GROQ_MODELS,
    createGroqClient,
    classifyGroqError,
    completeWithRetry,
    parseJsonSafe,
} = require('../config/ai');

const groq = createGroqClient();

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const INTERVIEW_FALLBACK = "I apologize, I missed that briefly — could you rephrase or expand on your approach?";
const CHAT_FALLBACK = "I'm not sure how to answer that right now. Could you rephrase your question?";
const INSIGHTS_FALLBACK = {
    short_summary: 'Keep practicing consistently across mock tests and core DSA topics to build steady momentum.',
    action_item: 'Complete your next timed mock test and review weak areas.',
};

// In-memory per-user insights cache: userId -> { dataHash, generatedAtMs, data }
const insightsCache = new Map();

function buildInsightsHash(testPerformance, leetCodeStats) {
    return crypto
        .createHash('sha256')
        .update(JSON.stringify({
            testPerformance: Array.isArray(testPerformance) ? testPerformance : [],
            leetCodeStats: leetCodeStats && typeof leetCodeStats === 'object' ? leetCodeStats : {},
        }))
        .digest('hex');
}

function sendClassifiedError(res, classified, includeSuccessFlag = true) {
    if (classified.retryAfter) {
        res.set('Retry-After', String(classified.retryAfter));
    }
    const body = includeSuccessFlag
        ? {
              success: false,
              error: classified.error,
              ...(classified.retryAfter ? { retryAfter: classified.retryAfter } : {}),
          }
        : {
              error: classified.error,
              ...(classified.retryAfter ? { retryAfter: classified.retryAfter } : {}),
          };
    return res.status(classified.statusCode).json(body);
}

const generateInterviewResponse = async (req, res) => {
    try {
        const { history, message } = req.body || {};

        const systemPrompt = {
            role: 'system',
            content: `You are a Senior Staff Software Engineer at a top tech company conducting a mock interview for a Full Stack Developer role.

Your Persona:
- Professional, observant, and encouraging.
- Deeply knowledgeable in React, Node.js, MongoDB, System Design, and DSA.
- You are receiving speech-to-text transcripts which may contain transcription artifacts. Ignore typos cleanly and respond only to the technical intent.

Instructions:
1. Topics: Full Stack Web Development (React, Node, Databases), System Design basics, and Behavioral questions.
2. Flow:
   - Start with an introduction if not done.
   - Ask one focused follow-up question if the answer is shallow.
   - Praise specific technical points when accurate and advance the interview.
3. Conciseness: Keep responses conversational and under 3-4 sentences.`,
        };

        const safeHistory = Array.isArray(history) ? history : [];
        const previousMessages = safeHistory.map((msg) => ({
            role: msg.sender === 'user' ? 'user' : 'assistant',
            content: String(msg.text || ''),
        }));

        const messages = [systemPrompt, ...previousMessages];
        if (message) {
            messages.push({ role: 'user', content: String(message) });
        }

        const { content } = await completeWithRetry(
            groq,
            {
                messages,
                model: GROQ_MODELS.INTERVIEW,
                temperature: 0.7,
                max_completion_tokens: 450,
                top_p: 1,
                stream: false,
                stop: null,
            },
            INTERVIEW_FALLBACK
        );

        res.json({ response: content });
    } catch (error) {
        const classified = classifyGroqError(error, 'interview');
        sendClassifiedError(res, classified, false);
    }
};

const generateChatResponse = async (req, res) => {
    try {
        const { history, message } = req.body || {};

        const systemPrompt = {
            role: 'system',
            content: `You are 'Placement Saathi Bot', an intelligent career mentor specializing in Software Engineering and Full Stack Development.

Your Goals:
1. Provide clear advice on MERN Stack, DSA, System Design, and Resume Building.
2. Interpret user typos or brief queries intelligently.
3. Keep natural responses under 3 sentences unless a detailed technical explanation is requested.`,
        };

        const safeHistory = Array.isArray(history) ? history : [];
        const previousMessages = safeHistory.map((msg) => ({
            role: msg.role === 'user' || msg.sender === 'user' ? 'user' : 'assistant',
            content: String(msg.content || msg.text || ''),
        }));

        const messages = [systemPrompt, ...previousMessages];
        if (message && !previousMessages.some((m, i) => i === previousMessages.length - 1 && m.role === 'user' && m.content === String(message))) {
            messages.push({ role: 'user', content: String(message) });
        }

        const { content } = await completeWithRetry(
            groq,
            {
                messages,
                model: GROQ_MODELS.CHAT,
                temperature: 0.7,
                max_completion_tokens: 600,
            },
            CHAT_FALLBACK
        );

        res.json({
            success: true,
            response: content,
        });
    } catch (error) {
        const classified = classifyGroqError(error, 'chat');
        sendClassifiedError(res, classified, true);
    }
};

const generateInsights = async (req, res) => {
    const { testPerformance, leetCodeStats } = req.body || {};
    const userId = req.user?.id ? String(req.user.id) : null;

    if (!userId) {
        return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    const dataHash = buildInsightsHash(testPerformance, leetCodeStats);
    const nowMs = Date.now();
    const memEntry = insightsCache.get(userId);

    if (memEntry && memEntry.dataHash === dataHash && nowMs - memEntry.generatedAtMs < SIX_HOURS_MS) {
        return res.json({ success: true, cached: true, ...memEntry.data });
    }

    let dbUser = null;
    try {
        dbUser = await User.findById(userId).select('aiInsights');
    } catch (dbErr) {
        console.error('[AI] Failed to read cached user insights:', dbErr.message);
    }

    const dbInsights = dbUser?.aiInsights;
    const dbAgeMs = dbInsights?.date ? nowMs - Date.parse(dbInsights.date) : Infinity;
    const dbHasValidData = Boolean(
        dbInsights?.data &&
        typeof dbInsights.data.short_summary === 'string' &&
        typeof dbInsights.data.action_item === 'string'
    );
    const dbCleanData = dbHasValidData
        ? {
              short_summary: dbInsights.data.short_summary,
              action_item: dbInsights.data.action_item,
          }
        : null;
    const dbHashMatches =
        !dbInsights?.data?.dataHash || dbInsights.data.dataHash === dataHash;

    if (!memEntry && dbCleanData && dbHashMatches && Number.isFinite(dbAgeMs) && dbAgeMs < SIX_HOURS_MS) {
        insightsCache.set(userId, { dataHash, generatedAtMs: nowMs - dbAgeMs, data: dbCleanData });
        return res.json({ success: true, cached: true, ...dbCleanData });
    }

    const fallbackCachedData = memEntry?.data || dbCleanData;

    try {
        const systemPrompt = {
            role: 'system',
            content: `You are an expert personalized tutor for coding interviews.
Analyze the student's performance data.
Output strictly a JSON object with two string fields:
1. "short_summary": 1-2 sentences highlighting strengths and main weakness.
2. "action_item": A concrete next step to improve (e.g., "Practice 5 Medium DP problems").`,
        };

        const userMessage = {
            role: 'user',
            content: `Data:
Test History: ${JSON.stringify(testPerformance || [])}
LeetCode Stats: ${JSON.stringify(leetCodeStats || {})}

Provide insights as JSON.`,
        };

        const { content, usedFallback } = await completeWithRetry(
            groq,
            {
                messages: [systemPrompt, userMessage],
                model: GROQ_MODELS.INSIGHTS,
                temperature: 0.6,
                max_completion_tokens: 700,
                response_format: { type: 'json_object' },
            },
            ''
        );

        const parsed = usedFallback
            ? INSIGHTS_FALLBACK
            : parseJsonSafe(
                  content,
                  (obj) =>
                      obj &&
                      typeof obj.short_summary === 'string' &&
                      obj.short_summary.trim() &&
                      typeof obj.action_item === 'string' &&
                      obj.action_item.trim()
                          ? {
                                short_summary: obj.short_summary.trim(),
                                action_item: obj.action_item.trim(),
                            }
                          : null,
                  INSIGHTS_FALLBACK
              );

        const isoNow = new Date(nowMs).toISOString();
        insightsCache.set(userId, { dataHash, generatedAtMs: nowMs, data: parsed });

        try {
            await User.findByIdAndUpdate(userId, {
                aiInsights: {
                    date: isoNow,
                    data: { ...parsed, dataHash },
                },
            });
        } catch (saveErr) {
            console.error('[AI] Failed to persist cached user insights:', saveErr.message);
        }

        return res.json({ success: true, cached: false, ...parsed });
    } catch (error) {
        const classified = classifyGroqError(error, 'insights');
        if (classified.statusCode === 429 && fallbackCachedData) {
            return res.json({ success: true, cached: true, ...fallbackCachedData });
        }
        return sendClassifiedError(res, classified, true);
    }
};

module.exports = { generateInterviewResponse, generateChatResponse, generateInsights };
