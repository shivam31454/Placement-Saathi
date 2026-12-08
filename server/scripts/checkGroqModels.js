const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const {
  GROQ_MODELS,
  logConfiguredModels,
  createGroqClient,
} = require('../config/ai');

const run = async () => {
  logConfiguredModels();

  if (!process.env.GROQ_API_KEY) {
    console.error('[checkGroqModels] GROQ_API_KEY is not set.');
    for (const [role, model] of Object.entries(GROQ_MODELS)) {
      console.log(`${role} (${model}): FAIL status=missing_api_key`);
    }
    process.exitCode = 1;
    return;
  }

  const groq = createGroqClient();
  let allPassed = true;

  for (const [role, model] of Object.entries(GROQ_MODELS)) {
    try {
      const completion = await groq.chat.completions.create({
        model,
        messages: [{ role: 'user', content: 'Reply with OK.' }],
        reasoning_effort: 'low',
        max_completion_tokens: 64,
      });

      const content = completion?.choices?.[0]?.message?.content;
      if (typeof content === 'string' && content.trim().length > 0) {
        console.log(`${role} (${model}): OK`);
      } else {
        allPassed = false;
        console.log(`${role} (${model}): FAIL status=empty_content`);
      }
    } catch (err) {
      allPassed = false;
      const status = err?.status || err?.statusCode || 'unknown';
      const code = err?.error?.error?.code || err?.code || '';
      const suffix = code ? ` code=${code}` : '';
      console.log(`${role} (${model}): FAIL status=${status}${suffix}`);
    }
  }

  if (!allPassed) {
    process.exitCode = 1;
  }
};

run();
