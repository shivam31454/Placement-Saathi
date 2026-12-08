const Groq = require('groq-sdk');

const GROQ_MODELS = {
  INTERVIEW: process.env.GROQ_MODEL_INTERVIEW || 'openai/gpt-oss-120b',
  CHAT: process.env.GROQ_MODEL_CHAT || 'openai/gpt-oss-120b',
  INSIGHTS: process.env.GROQ_MODEL_INSIGHTS || 'openai/gpt-oss-20b',
  PRACTICE: process.env.GROQ_MODEL_PRACTICE || 'openai/gpt-oss-20b',
};

let hasLoggedModels = false;

function logConfiguredModels() {
  if (hasLoggedModels) return;
  hasLoggedModels = true;
  console.info(
    `[AI] Configured Groq models: interview=${GROQ_MODELS.INTERVIEW}, chat=${GROQ_MODELS.CHAT}, insights=${GROQ_MODELS.INSIGHTS}, practice=${GROQ_MODELS.PRACTICE}`
  );
}

function createGroqClient(apiKey = process.env.GROQ_API_KEY) {
  return new Groq({ apiKey });
}

function extractRetryAfter(error) {
  const headers = error?.headers;
  if (!headers) return null;
  if (typeof headers.get === 'function') {
    return headers.get('retry-after') || null;
  }
  return headers['retry-after'] || headers['Retry-After'] || null;
}

/**
 * Classifies Groq API failures cleanly without logging keys or user content.
 */
function classifyGroqError(error, context = 'completion') {
  const status = error?.status ?? error?.statusCode ?? error?.response?.status ?? null;
  const errCode = error?.error?.code || error?.code || '';
  const errMessage = error?.error?.message || error?.message || 'Unknown AI error';

  console.error(
    `[AI] Groq error (${context}): status=${status ?? 'unknown'} code=${errCode || 'none'} message=${errMessage}`
  );

  if (status === 429 || errCode === 'rate_limit_exceeded') {
    const retryAfter = extractRetryAfter(error);
    return {
      statusCode: 429,
      retryAfter,
      error: retryAfter
        ? `AI rate limit reached. Please retry after ${retryAfter}s.`
        : 'AI rate limit reached. Please wait a moment and try again.',
    };
  }

  const combined = `${errCode} ${errMessage}`;
  const isModelOrAuthIssue =
    status === 401 ||
    status === 403 ||
    status === 404 ||
    /decommissioned|model_not_found|does not exist|not found|invalid_api_key|authentication/i.test(combined) ||
    (status === 400 && /model|decommission/i.test(errMessage));

  if (isModelOrAuthIssue) {
    return {
      statusCode: 503,
      retryAfter: null,
      error: 'AI is temporarily unavailable',
    };
  }

  return {
    statusCode: 500,
    retryAfter: null,
    error: 'Failed to generate AI response',
  };
}

/**
 * Calls Groq chat.completions for reasoning models (reasoning_effort: 'low'),
 * extracts only message.content (never reasoning text), retries once on empty
 * content, and returns a safe fallback string if still empty.
 */
async function completeWithRetry(groqClient, params, fallbackText) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const completion = await groqClient.chat.completions.create({
      ...params,
      reasoning_effort: 'low',
    });
    const rawContent = completion?.choices?.[0]?.message?.content;
    const text = typeof rawContent === 'string' ? rawContent.trim() : '';
    if (text) {
      return { content: text, usedFallback: false };
    }
  }
  return { content: fallbackText, usedFallback: true };
}

/**
 * Defensively strips optional markdown code fences and parses JSON, falling
 * back cleanly when output is malformed or fails validation.
 */
function parseJsonSafe(rawText, validate, fallbackValue) {
  if (typeof rawText !== 'string' || !rawText.trim()) return fallbackValue;
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (typeof validate === 'function') {
      const checked = validate(parsed);
      return checked ?? fallbackValue;
    }
    return parsed;
  } catch {
    return fallbackValue;
  }
}

module.exports = {
  GROQ_MODELS,
  logConfiguredModels,
  createGroqClient,
  classifyGroqError,
  completeWithRetry,
  parseJsonSafe,
};
