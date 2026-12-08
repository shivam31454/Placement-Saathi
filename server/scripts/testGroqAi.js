const assert = require('assert');

let mockCreateImpl = async () => {
  throw new Error('mockCreateImpl not configured');
};

// Stub groq-sdk in require cache before requiring server/config/ai or controllers.
const groqSdkPath = require.resolve('groq-sdk');
require.cache[groqSdkPath] = {
  id: groqSdkPath,
  filename: groqSdkPath,
  loaded: true,
  exports: class MockGroq {
    constructor() {
      this.chat = {
        completions: {
          create: (params) => mockCreateImpl(params),
        },
      };
    }
  },
};

// Clear any custom env overrides before loading config/ai defaults test
delete process.env.GROQ_MODEL_INTERVIEW;
delete process.env.GROQ_MODEL_CHAT;
delete process.env.GROQ_MODEL_INSIGHTS;
delete process.env.GROQ_MODEL_PRACTICE;
process.env.GROQ_API_KEY = 'gsk_test_secret_should_never_be_logged';

const { GROQ_MODELS, logConfiguredModels } = require('../config/ai');
const User = require('../models/User');
const Topic = require('../models/Topic');
const PracticeQuestion = require('../models/PracticeQuestion');
const {
  generateInterviewResponse,
  generateChatResponse,
  generateInsights,
} = require('../controllers/aiController');
const { generatePracticeTest } = require('../controllers/practiceController');
const aiRoutes = require('../routes/aiRoutes');
const { protect } = require('../middleware/auth');

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    set(name, value) {
      this.headers[name.toLowerCase()] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

async function runTests() {
  // 1. Default model names & startup logging (once, no API key leaked)
  assert.strictEqual(GROQ_MODELS.INTERVIEW, 'openai/gpt-oss-120b');
  assert.strictEqual(GROQ_MODELS.CHAT, 'openai/gpt-oss-120b');
  assert.strictEqual(GROQ_MODELS.INSIGHTS, 'openai/gpt-oss-20b');
  assert.strictEqual(GROQ_MODELS.PRACTICE, 'openai/gpt-oss-20b');

  const loggedLines = [];
  const origInfo = console.info;
  console.info = (...args) => loggedLines.push(args.join(' '));
  try {
    logConfiguredModels();
    logConfiguredModels(); // second call must be a no-op
  } finally {
    console.info = origInfo;
  }
  assert.strictEqual(loggedLines.length, 1, 'Expected model config to log exactly once');
  assert(!loggedLines[0].includes('gsk_test_secret'), 'API key must never appear in logs');

  // 2. Interview success + ignoring reasoning text
  {
    let seenParams = null;
    mockCreateImpl = async (params) => {
      seenParams = params;
      return {
        choices: [
          {
            message: {
              content: 'Good point. How would you handle cache invalidation?',
              reasoning: 'SECRET_REASONING_SHOULD_NOT_LEAK',
            },
          },
        ],
      };
    };
    const req = { body: { history: [{ sender: 'ai', text: 'Hi' }], message: 'I would use Redis.' } };
    const res = createMockRes();
    await generateInterviewResponse(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(seenParams.model, 'openai/gpt-oss-120b');
    assert.strictEqual(seenParams.reasoning_effort, 'low');
    assert.strictEqual(
      res.body.response,
      'Good point. How would you handle cache invalidation?'
    );
    assert(!JSON.stringify(res.body).includes('SECRET_REASONING'));
  }

  // 3. Empty reply retried once -> recovers on second attempt
  {
    let calls = 0;
    mockCreateImpl = async () => {
      calls += 1;
      if (calls === 1) {
        return {
          choices: [{ message: { content: '   ', reasoning: 'thinking only' } }],
        };
      }
      return { choices: [{ message: { content: 'Recovered reply.' } }] };
    };
    const res = createMockRes();
    await generateInterviewResponse({ body: { history: [], message: 'Hello' } }, res);
    assert.strictEqual(calls, 2);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.response, 'Recovered reply.');
  }

  // 4. Persistent empty reply -> safe fallback instead of empty string
  {
    let calls = 0;
    mockCreateImpl = async () => {
      calls += 1;
      return {
        choices: [{ message: { content: '', reasoning: 'only reasoning' } }],
      };
    };
    const res = createMockRes();
    await generateChatResponse({ body: { history: [], message: 'Explain REST' } }, res);
    assert.strictEqual(calls, 2);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert(typeof res.body.response === 'string' && res.body.response.length > 0);
    assert(!res.body.response.includes('only reasoning'));
  }

  // Silence expected console.error noise during simulated failures
  const origError = console.error;
  console.error = () => {};
  try {
    // 5. 429 handling with Retry-After header
    {
      mockCreateImpl = async () => {
        const err = new Error('Rate limit exceeded');
        err.status = 429;
        err.headers = { 'retry-after': '18' };
        throw err;
      };
      const res = createMockRes();
      await generateInterviewResponse({ body: { history: [], message: 'Hi' } }, res);
      assert.strictEqual(res.statusCode, 429);
      assert.strictEqual(res.headers['retry-after'], '18');
      assert.strictEqual(res.body.retryAfter, '18');
      assert(res.body.error.includes('18'));
    }

    // 6. Model-not-found / decommissioned / auth -> 503 "AI is temporarily unavailable"
    for (const errSpec of [
      { status: 404, error: { code: 'model_not_found', message: 'Model does not exist' } },
      { status: 400, error: { code: 'model_decommissioned', message: 'Model decommissioned' } },
      { status: 401, error: { code: 'invalid_api_key', message: 'Invalid API key' } },
    ]) {
      mockCreateImpl = async () => {
        const err = new Error(errSpec.error.message);
        err.status = errSpec.status;
        err.error = errSpec.error;
        throw err;
      };
      const res = createMockRes();
      await generateChatResponse({ body: { history: [], message: 'Help' } }, res);
      assert.strictEqual(res.statusCode, 503);
      assert.strictEqual(res.body.success, false);
      assert.strictEqual(res.body.error, 'AI is temporarily unavailable');
    }

    // 7. Unknown failure -> 500 generic error
    {
      mockCreateImpl = async () => {
        throw new Error('Unexpected upstream crash');
      };
      const res = createMockRes();
      await generateChatResponse({ body: { history: [], message: 'Help' } }, res);
      assert.strictEqual(res.statusCode, 500);
      assert.strictEqual(res.body.error, 'Failed to generate AI response');
    }

    // 8. Insights route protection + auth check + 6h/hash caching + 429 cached fallback
    {
      const insightsLayer = aiRoutes.stack.find((l) => l.route?.path === '/insights');
      assert(insightsLayer, '/insights route must be registered');
      const usesProtect = insightsLayer.route.stack.some((s) => s.handle === protect);
      assert(usesProtect, '/insights route must use protect middleware');

      // Missing req.user -> 401
      const unauthRes = createMockRes();
      await generateInsights({ body: {} }, unauthRes);
      assert.strictEqual(unauthRes.statusCode, 401);

      let storedAiInsights = null;
      const origFindById = User.findById;
      const origFindByIdAndUpdate = User.findByIdAndUpdate;
      User.findById = () => ({
        select: async () => ({ aiInsights: storedAiInsights }),
      });
      User.findByIdAndUpdate = async (_id, update) => {
        storedAiInsights = update.aiInsights;
      };

      try {
        let groqCalls = 0;
        mockCreateImpl = async () => {
          groqCalls += 1;
          return {
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    short_summary: `Generated summary #${groqCalls}`,
                    action_item: 'Solve 3 graph problems.',
                  }),
                },
              },
            ],
          };
        };

        const reqSame = {
          user: { id: 'user-cache-test-1' },
          body: { testPerformance: [{ score: 80 }], leetCodeStats: { totalSolved: 50 } },
        };

        // First call: cache miss -> calls Groq
        const res1 = createMockRes();
        await generateInsights(reqSame, res1);
        assert.strictEqual(res1.statusCode, 200);
        assert.strictEqual(res1.body.cached, false);
        assert.strictEqual(res1.body.short_summary, 'Generated summary #1');
        assert.strictEqual(groqCalls, 1);

        // Repeat call with same payload: cache hit -> zero Groq calls
        const res2 = createMockRes();
        await generateInsights(reqSame, res2);
        assert.strictEqual(res2.statusCode, 200);
        assert.strictEqual(res2.body.cached, true);
        assert.strictEqual(res2.body.short_summary, 'Generated summary #1');
        assert.strictEqual(groqCalls, 1);

        // Changed data: regenerates
        const reqChanged = {
          user: { id: 'user-cache-test-1' },
          body: { testPerformance: [{ score: 92 }], leetCodeStats: { totalSolved: 65 } },
        };
        const res3 = createMockRes();
        await generateInsights(reqChanged, res3);
        assert.strictEqual(res3.statusCode, 200);
        assert.strictEqual(res3.body.cached, false);
        assert.strictEqual(res3.body.short_summary, 'Generated summary #2');
        assert.strictEqual(groqCalls, 2);

        // 429 on changed data returns existing cached insight instead of failing
        mockCreateImpl = async () => {
          const err = new Error('Too many requests');
          err.status = 429;
          throw err;
        };
        const reqChangedAgain = {
          user: { id: 'user-cache-test-1' },
          body: { testPerformance: [{ score: 95 }], leetCodeStats: { totalSolved: 70 } },
        };
        const res4 = createMockRes();
        await generateInsights(reqChangedAgain, res4);
        assert.strictEqual(res4.statusCode, 200);
        assert.strictEqual(res4.body.cached, true);
        assert.strictEqual(res4.body.short_summary, 'Generated summary #2');

        // Stale DB cache (>6h old) on cold user hits Groq again
        storedAiInsights = {
          date: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(),
          data: { short_summary: 'Old insight', action_item: 'Old step' },
        };
        mockCreateImpl = async () => ({
          choices: [
            {
              message: {
                content: '```json\n{"short_summary":"Fresh insight","action_item":"Review DP"}\n```',
              },
            },
          ],
        });
        const res5 = createMockRes();
        await generateInsights(
          { user: { id: 'user-cold-stale' }, body: { testPerformance: [], leetCodeStats: {} } },
          res5
        );
        assert.strictEqual(res5.statusCode, 200);
        assert.strictEqual(res5.body.cached, false);
        assert.strictEqual(res5.body.short_summary, 'Fresh insight');
      } finally {
        User.findById = origFindById;
        User.findByIdAndUpdate = origFindByIdAndUpdate;
      }
    }

    // 9. Practice controller: JSON parsing + model_not_found -> 503
    {
      const origPqFind = PracticeQuestion.find;
      const origPqCreate = PracticeQuestion.create;
      const origTopicFindById = Topic.findById;

      PracticeQuestion.find = () => ({ limit: async () => [] });
      PracticeQuestion.create = async (doc) => ({ _id: 'q1', ...doc });
      Topic.findById = () => ({
        populate: async () => ({ _id: 't1', title: 'Arrays', subject: { _id: 's1', name: 'DSA' } }),
      });

      try {
        mockCreateImpl = async (params) => {
          assert.strictEqual(params.model, 'openai/gpt-oss-20b');
          assert.strictEqual(params.reasoning_effort, 'low');
          return {
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    questions: [
                      {
                        questionText: 'Time complexity of binary search?',
                        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
                        correctAnswer: 'O(log n)',
                        explanation: 'Halves search range each step.',
                      },
                    ],
                  }),
                },
              },
            ],
          };
        };
        const resOk = createMockRes();
        await generatePracticeTest({ body: { topicId: 't1', difficulty: 'Easy' } }, resOk);
        assert.strictEqual(resOk.statusCode, 200);
        assert.strictEqual(resOk.body.success, true);
        assert.strictEqual(resOk.body.data.length, 1);

        // Missing model returns 503
        mockCreateImpl = async () => {
          const err = new Error('Model not found');
          err.status = 404;
          throw err;
        };
        const res503 = createMockRes();
        await generatePracticeTest({ body: { topicId: 't1', difficulty: 'Easy' } }, res503);
        assert.strictEqual(res503.statusCode, 503);
        assert.strictEqual(res503.body.error, 'AI is temporarily unavailable');
      } finally {
        PracticeQuestion.find = origPqFind;
        PracticeQuestion.create = origPqCreate;
        Topic.findById = origTopicFindById;
      }
    }
  } finally {
    console.error = origError;
  }

  console.log('ALL MOCKED GROQ AI TESTS PASSED (9/9 suites)');
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
