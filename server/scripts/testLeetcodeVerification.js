/**
 * Self-contained verification test suite for LeetCode linking, serialization,
 * uniqueness, concurrency guard, rate limiting, and route removal.
 *
 * Run from repository root:
 *   node server/scripts/testLeetcodeVerification.js
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const Module = require('node:module');
const express = require('express');
const mongoose = require('mongoose');

const serializeSafeUser = require('../utils/serializeUser');
const UserModel = require('../models/User');

function testSerializer() {
  const future = new Date(Date.now() + 15 * 60 * 1000);
  const past = new Date(Date.now() - 60 * 1000);

  const noneUser = serializeSafeUser({
    _id: 'u1',
    name: 'Alice',
    email: 'a@test.com',
    role: 'student',
    password: 'hashed_secret_password',
    leetcodeUsername: 'spoofed',
    leetcodeVerified: false,
    leetcodePendingUsername: null,
    leetcodeVerificationCode: null,
    leetcodeVerificationExpiry: null,
    leetcodeResetNotice: true,
  });
  assert.equal(noneUser.leetcodeStatus, 'none');
  assert.equal(noneUser.leetcodeUsername, null);
  assert.equal(noneUser.leetcodePending, null);
  assert.equal(noneUser.password, undefined);
  assert.equal(noneUser.leetcodeResetNotice, true);

  const pendingUser = serializeSafeUser({
    _id: 'u2',
    name: 'Bob',
    email: 'b@test.com',
    role: 'student',
    password: 'hashed_secret_password',
    leetcodeUsername: null,
    leetcodeVerified: false,
    leetcodePendingUsername: 'bob_lc',
    leetcodeVerificationCode: 'PS-1234abcd',
    leetcodeVerificationExpiry: future,
  });
  assert.equal(pendingUser.leetcodeStatus, 'pending');
  assert.equal(pendingUser.leetcodeUsername, null);
  assert.deepEqual(pendingUser.leetcodePending, {
    username: 'bob_lc',
    code: 'PS-1234abcd',
    expiresAt: future.toISOString(),
  });
  assert.equal(pendingUser.password, undefined);

  const expiredUser = serializeSafeUser({
    _id: 'u3',
    name: 'Carol',
    email: 'c@test.com',
    role: 'student',
    leetcodeVerified: false,
    leetcodePendingUsername: 'carol_lc',
    leetcodeVerificationCode: 'PS-deadbeef',
    leetcodeVerificationExpiry: past,
  });
  assert.equal(expiredUser.leetcodeStatus, 'none');
  assert.equal(expiredUser.leetcodePending, null);

  const verifiedUser = serializeSafeUser({
    _id: 'u4',
    name: 'Dan',
    email: 'd@test.com',
    role: 'student',
    leetcodeUsername: 'DanCanonical',
    leetcodeVerified: true,
    leetcodePendingUsername: 'stale',
    leetcodeVerificationCode: 'PS-stale',
    leetcodeVerificationExpiry: future,
  });
  assert.equal(verifiedUser.leetcodeStatus, 'verified');
  assert.equal(verifiedUser.leetcodeUsername, 'DanCanonical');
  assert.equal(verifiedUser.leetcodePending, null);
  assert.equal(Object.prototype.hasOwnProperty.call(verifiedUser, 'leetcodeVerificationCode'), false);
}

function testSchemaSelectFalse() {
  assert.equal(UserModel.schema.path('password').options.select, false);
  assert.equal(UserModel.schema.path('leetcodePendingUsername').options.select, false);
  assert.equal(UserModel.schema.path('leetcodeVerificationCode').options.select, false);
  assert.equal(UserModel.schema.path('leetcodeVerificationExpiry').options.select, false);
}

async function testRoutesAndControllers() {
  // In-memory store backing User queries cleanly
  const usersDb = new Map([
    [
      'user-1',
      {
        _id: 'user-1',
        name: 'Student One',
        email: 'one@example.com',
        role: 'student',
        password: '$2b$10$secretpasswordhash',
        leetcodeUsername: null,
        leetcodeVerified: false,
        leetcodePendingUsername: null,
        leetcodeVerificationCode: null,
        leetcodeVerificationExpiry: null,
        leetcodeResetNotice: false,
      },
    ],
    [
      'user-2',
      {
        _id: 'user-2',
        name: 'Student Two',
        email: 'two@example.com',
        role: 'student',
        password: '$2b$10$secretpasswordhash2',
        leetcodeUsername: null,
        leetcodeVerified: false,
        leetcodePendingUsername: null,
        leetcodeVerificationCode: null,
        leetcodeVerificationExpiry: null,
        leetcodeResetNotice: false,
      },
    ],
  ]);

  let mockRealName = '';
  let delayProfileFetchMs = 0;
  let graphqlCalls = 0;

  const projectDoc = (doc, selectStr = '') => {
    if (!doc) return null;
    const out = { ...doc };
    const tokens = String(selectStr).split(/\s+/).filter(Boolean);
    const hidden = new Set(['password', 'leetcodePendingUsername', 'leetcodeVerificationCode', 'leetcodeVerificationExpiry']);
    for (const t of tokens) {
      if (t.startsWith('+')) hidden.delete(t.slice(1));
      if (t.startsWith('-')) hidden.add(t.slice(1));
    }
    for (const field of hidden) delete out[field];
    return out;
  };

  const makeQuery = (resolver) => {
    let selectArg = '';
    const q = {
      select(s) {
        selectArg = s;
        return q;
      },
      then(resolve, reject) {
        return Promise.resolve(resolver(selectArg)).then(resolve, reject);
      },
    };
    return q;
  };

  // Monkey-patch User static query methods temporarily via Module mock or direct stubbing
  const origFindById = UserModel.findById;
  const origFindOne = UserModel.findOne;
  const origFind = UserModel.find;
  const origFindByIdAndUpdate = UserModel.findByIdAndUpdate;
  const origFindOneAndUpdate = UserModel.findOneAndUpdate;

  const originalLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === 'axios') {
      return {
        post: async (_url, payload) => {
          graphqlCalls += 1;
          const uname = payload?.variables?.username;
          if (payload?.query?.includes('userStats')) {
            return {
              data: {
                data: {
                  matchedUser: {
                    username: 'Alice_LC',
                    submitStats: { acSubmissionNum: [{ difficulty: 'All', count: 10 }, { difficulty: 'Easy', count: 5 }, { difficulty: 'Medium', count: 4 }, { difficulty: 'Hard', count: 1 }] },
                    submissionCalendar: '{}',
                    tagProblemCounts: { fundamental: [], intermediate: [], advanced: [] },
                  },
                },
              },
            };
          }
          if (delayProfileFetchMs > 0 && payload?.query?.includes('realName')) {
            await new Promise((r) => setTimeout(r, delayProfileFetchMs));
          }
          if (uname === 'unknown_user') {
            return { data: { data: { matchedUser: null } } };
          }
          return {
            data: {
              data: {
                matchedUser: {
                  username: 'Alice_LC',
                  profile: { aboutMe: '', realName: mockRealName },
                },
              },
            },
          };
        },
      };
    }
    if (request === '../middleware/auth' || request.endsWith('middleware\\auth') || request.endsWith('middleware/auth')) {
      return {
        protect: (req, _res, next) => {
          const uid = req.headers['x-test-user'] || 'user-1';
          const u = usersDb.get(uid);
          req.user = { id: uid, role: u?.role || 'student' };
          next();
        },
        authorize: () => (_req, _res, next) => next(),
      };
    }
    return originalLoad.apply(this, arguments);
  };

  UserModel.findById = (id) => makeQuery((sel) => projectDoc(usersDb.get(id), sel));
  UserModel.find = (filter) =>
    makeQuery((sel) => {
      const list = Array.from(usersDb.values()).filter((u) => !filter?.role || u.role === filter.role);
      return list.map((d) => projectDoc(d, sel));
    });
  UserModel.findOne = (filter) =>
    makeQuery((sel) => {
      for (const u of usersDb.values()) {
        if (filter._id?.$ne && u._id === filter._id.$ne) continue;
        if (filter.leetcodeVerified !== undefined && u.leetcodeVerified !== filter.leetcodeVerified) continue;
        if (filter.leetcodeUsername?.$regex) {
          if (!u.leetcodeUsername || !filter.leetcodeUsername.$regex.test(u.leetcodeUsername)) continue;
        }
        return projectDoc(u, sel);
      }
      return null;
    });
  UserModel.findByIdAndUpdate = async (id, update) => {
    const doc = usersDb.get(id);
    if (!doc) return null;
    Object.assign(doc, update.$set || update);
    return projectDoc(doc);
  };
  UserModel.findOneAndUpdate = async (filter, update) => {
    const doc = usersDb.get(filter._id);
    if (!doc) return null;
    if (doc.leetcodePendingUsername !== filter.leetcodePendingUsername) return null;
    if (doc.leetcodeVerificationCode !== filter.leetcodeVerificationCode) return null;
    if (filter.leetcodeVerified?.$ne === true && doc.leetcodeVerified === true) return null;
    Object.assign(doc, update.$set || update);
    return projectDoc(doc);
  };

  // Fresh require after stubs
  delete require.cache[require.resolve('../controllers/leetcodeController')];
  delete require.cache[require.resolve('../routes/leetcodeRoutes')];
  delete require.cache[require.resolve('../controllers/auth')];
  delete require.cache[require.resolve('../controllers/adminController')];

  const leetcodeRoutes = require('../routes/leetcodeRoutes');
  const authController = require('../controllers/auth');
  const adminController = require('../controllers/adminController');

  const app = express();
  app.use(express.json());
  app.use('/api/v1/leetcode', leetcodeRoutes);
  app.get('/api/v1/auth/me', (req, res, next) => {
    const uid = req.headers['x-test-user'] || 'user-1';
    req.user = { id: uid };
    return authController.getMe(req, res, next);
  });
  app.get('/api/v1/admin/students', adminController.getStudents);

  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const reqJson = async (method, pathUrl, body, userId = 'user-1') => {
    const res = await fetch(`${baseUrl}${pathUrl}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-test-user': userId,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }
    return { status: res.status, data: json };
  };

  try {
    // 1. Old removed route returns 404
    const removedRes = await reqJson('POST', '/leetcode/username', { username: 'Alice_LC' });
    assert.equal(removedRes.status, 404);

    // 2. Initiate stores pending ONLY; reload sees pending + code; analytics rejected without calling LeetCode
    const initRes = await reqJson('POST', '/leetcode/initiate-verification', { username: 'alice_lc' });
    assert.equal(initRes.status, 200);
    const code = initRes.data.verificationCode;
    assert.match(code, /^PS-[a-f0-9]{8}$/);
    assert.equal(usersDb.get('user-1').leetcodeUsername, null);
    assert.equal(usersDb.get('user-1').leetcodeVerified, false);

    const mePending = await reqJson('GET', '/auth/me');
    assert.equal(mePending.status, 200);
    assert.equal(mePending.data.data.leetcodeStatus, 'pending');
    assert.equal(mePending.data.data.leetcodeUsername, null);
    assert.equal(mePending.data.data.leetcodePending.code, code);
    assert.equal(mePending.data.data.leetcodePending.username, 'Alice_LC');
    assert.equal(mePending.data.data.password, undefined);

    const callsBeforeAnalytics = graphqlCalls;
    const unverifiedAnalytics = await reqJson('GET', '/leetcode/analytics');
    assert.equal(unverifiedAnalytics.status, 400);
    assert.equal(graphqlCalls, callsBeforeAnalytics);

    // 3. Admin students response hides password, codes, and pending username
    const adminStudents = await reqJson('GET', '/admin/students');
    assert.equal(adminStudents.status, 200);
    for (const s of adminStudents.data.data) {
      assert.equal(s.password, undefined);
      assert.equal(s.leetcodeVerificationCode, undefined);
      assert.equal(s.leetcodeVerificationExpiry, undefined);
      assert.equal(s.leetcodePendingUsername, undefined);
    }

    // 4. Wrong code fails cleanly and keeps pending
    mockRealName = 'Some Other Name';
    const wrongVerify = await reqJson('POST', '/leetcode/verify');
    assert.equal(wrongVerify.status, 400);
    assert.equal(usersDb.get('user-1').leetcodeVerified, false);

    // 5. Expired code returns clear message & /auth/me reports 'none'
    const savedExpiry = usersDb.get('user-1').leetcodeVerificationExpiry;
    usersDb.get('user-1').leetcodeVerificationExpiry = new Date(Date.now() - 1000);
    const meExpired = await reqJson('GET', '/auth/me');
    assert.equal(meExpired.data.data.leetcodeStatus, 'none');
    assert.equal(meExpired.data.data.leetcodePending, null);
    const expiredVerify = await reqJson('POST', '/leetcode/verify');
    assert.equal(expiredVerify.status, 400);
    assert.match(expiredVerify.data.error, /expired/i);
    usersDb.get('user-1').leetcodeVerificationExpiry = savedExpiry;

    // 6. Simultaneous verify calls on same account: one succeeds, concurrent one returns 409
    mockRealName = `Alice ${code}`;
    delayProfileFetchMs = 80;
    const [v1, v2] = await Promise.all([
      reqJson('POST', '/leetcode/verify'),
      reqJson('POST', '/leetcode/verify'),
    ]);
    delayProfileFetchMs = 0;
    const statuses = [v1.status, v2.status].sort();
    assert.deepEqual(statuses, [200, 409]);
    assert.equal(usersDb.get('user-1').leetcodeVerified, true);
    assert.equal(usersDb.get('user-1').leetcodeUsername, 'Alice_LC');

    // Verified analytics now works
    const verifiedAnalytics = await reqJson('GET', '/leetcode/analytics');
    assert.equal(verifiedAnalytics.status, 200);
    assert.equal(verifiedAnalytics.data.data.username, 'Alice_LC');

    // 7. Second account trying same verified username (case-insensitive) gets 409
    const init2 = await reqJson('POST', '/leetcode/initiate-verification', { username: 'aLiCe_lC' }, 'user-2');
    assert.equal(init2.status, 200);
    mockRealName = `Second ${init2.data.verificationCode}`;
    const dupVerify = await reqJson('POST', '/leetcode/verify', null, 'user-2');
    assert.equal(dupVerify.status, 409);

    // Cancel clears user-2 pending
    const cancel2 = await reqJson('POST', '/leetcode/cancel-verification', null, 'user-2');
    assert.equal(cancel2.status, 200);
    const me2 = await reqJson('GET', '/auth/me', null, 'user-2');
    assert.equal(me2.data.data.leetcodeStatus, 'none');

    // 8. Unlink clears everything for user-1
    const unlinkRes = await reqJson('POST', '/leetcode/unlink');
    assert.equal(unlinkRes.status, 200);
    const meAfterUnlink = await reqJson('GET', '/auth/me');
    assert.equal(meAfterUnlink.data.data.leetcodeStatus, 'none');
    assert.equal(meAfterUnlink.data.data.leetcodeUsername, null);
    assert.equal(meAfterUnlink.data.data.leetcodePending, null);

    // 9. Per-user rate limit on initiate-verification (max 10 in 15m window; 404 unknown user not counted)
    for (let i = 0; i < 3; i += 1) {
      const notFoundRes = await reqJson('POST', '/leetcode/initiate-verification', { username: 'unknown_user' });
      assert.equal(notFoundRes.status, 404);
    }
    // user-1 had 1 valid call earlier; 9 more valid calls succeed despite 3 failed 404 lookups, 11th returns 429
    for (let i = 0; i < 9; i += 1) {
      const r = await reqJson('POST', '/leetcode/initiate-verification', { username: 'alice_lc' });
      assert.equal(r.status, 200);
    }
    const rateLimited = await reqJson('POST', '/leetcode/initiate-verification', { username: 'alice_lc' });
    assert.equal(rateLimited.status, 429);
  } finally {
    server.close();
    Module._load = originalLoad;
    UserModel.findById = origFindById;
    UserModel.findOne = origFindOne;
    UserModel.find = origFind;
    UserModel.findByIdAndUpdate = origFindByIdAndUpdate;
    UserModel.findOneAndUpdate = origFindOneAndUpdate;
  }
}

async function run() {
  testSerializer();
  testSchemaSelectFalse();
  await testRoutesAndControllers();
  console.log('ALL LEETCODE VERIFICATION SERVER TESTS PASSED (10/10 cases)');
  await mongoose.disconnect().catch(() => {});
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
