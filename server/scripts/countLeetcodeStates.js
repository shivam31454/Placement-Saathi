/**
 * Read-only diagnostic script: counts User documents by LeetCode verification state.
 * Prints aggregate counts ONLY (zero PII, zero usernames, emails, IDs, or codes).
 * Performs NO writes and registers NO schema mutations.
 *
 * Usage (from repository root or server/):
 *   MONGO_URI="mongodb://127.0.0.1:27017/placement_saathi_copy" node server/scripts/countLeetcodeStates.js
 * Or using server/.env by default:
 *   node server/scripts/countLeetcodeStates.js
 */
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const mongoUri = process.env.MONGO_URI;
if (!mongoUri) {
  console.error('Missing MONGO_URI environment variable.');
  process.exit(1);
}

async function main() {
  await mongoose.connect(mongoUri, { readPreference: 'secondaryPreferred' });
  const users = mongoose.connection.collection('users');

  const hasNonEmptyString = (field) => ({
    [field]: { $type: 'string', $ne: '' },
  });

  const noUsernameExpr = {
    $or: [
      { leetcodeUsername: { $exists: false } },
      { leetcodeUsername: null },
      { leetcodeUsername: '' },
    ],
  };

  const hasUsernameExpr = {
    $and: [
      { leetcodeUsername: { $exists: true } },
      { leetcodeUsername: { $type: 'string' } },
      { leetcodeUsername: { $ne: '' } },
    ],
  };

  const hasPendingCodeExpr = {
    $and: [
      { leetcodeVerificationCode: { $exists: true } },
      { leetcodeVerificationCode: { $type: 'string' } },
      { leetcodeVerificationCode: { $ne: '' } },
    ],
  };

  const noPendingCodeExpr = {
    $or: [
      { leetcodeVerificationCode: { $exists: false } },
      { leetcodeVerificationCode: null },
      { leetcodeVerificationCode: '' },
    ],
  };

  const now = new Date();
  const notExpiredExpr = { leetcodeVerificationExpiry: { $gt: now } };
  const expiredOrMissingExpiryExpr = {
    $or: [
      { leetcodeVerificationExpiry: { $exists: false } },
      { leetcodeVerificationExpiry: null },
      { leetcodeVerificationExpiry: { $lte: now } },
    ],
  };

  const [
    totalUsers,
    noUsername,
    usernameWithUnexpiredCode,
    usernameWithExpiredCode,
    usernameWithVerified,
    usernameOnlyNoCodeNoVerified,
    verifiedButWithLeftoverCode,
    duplicateVerifiedGroups,
    duplicateAnyUsernameGroups,
  ] = await Promise.all([
    users.countDocuments({}),
    users.countDocuments(noUsernameExpr),
    users.countDocuments({
      $and: [
        hasUsernameExpr,
        hasPendingCodeExpr,
        notExpiredExpr,
        { leetcodeVerified: { $ne: true } },
      ],
    }),
    users.countDocuments({
      $and: [
        hasUsernameExpr,
        hasPendingCodeExpr,
        expiredOrMissingExpiryExpr,
        { leetcodeVerified: { $ne: true } },
      ],
    }),
    users.countDocuments({
      $and: [hasUsernameExpr, { leetcodeVerified: true }],
    }),
    users.countDocuments({
      $and: [
        hasUsernameExpr,
        noPendingCodeExpr,
        { leetcodeVerified: { $ne: true } },
      ],
    }),
    users.countDocuments({
      $and: [
        hasUsernameExpr,
        hasNonEmptyString('leetcodeVerificationCode'),
        { leetcodeVerified: true },
      ],
    }),
    users
      .aggregate([
        { $match: { $and: [hasUsernameExpr, { leetcodeVerified: true }] } },
        {
          $group: {
            _id: { $toLower: '$leetcodeUsername' },
            count: { $sum: 1 },
          },
        },
        { $match: { count: { $gt: 1 } } },
        { $count: 'duplicateGroups' },
      ])
      .toArray(),
    users
      .aggregate([
        { $match: hasUsernameExpr },
        {
          $group: {
            _id: { $toLower: '$leetcodeUsername' },
            count: { $sum: 1 },
          },
        },
        { $match: { count: { $gt: 1 } } },
        { $count: 'duplicateGroups' },
      ])
      .toArray(),
  ]);

  console.log(
    JSON.stringify(
      {
        totalUsers,
        states: {
          noUsername,
          verifiedUntouched: usernameWithVerified,
          unverifiedWithUsernameNoCode: usernameOnlyNoCodeNoVerified,
          unverifiedWithUnexpiredCode: usernameWithUnexpiredCode,
          unverifiedWithExpiredCode: usernameWithExpiredCode,
        },
        anomalies: {
          verifiedWithLeftoverCode: verifiedButWithLeftoverCode,
          duplicateVerifiedCaseInsensitiveGroups:
            duplicateVerifiedGroups[0]?.duplicateGroups || 0,
          duplicateAllCaseInsensitiveGroups:
            duplicateAnyUsernameGroups[0]?.duplicateGroups || 0,
        },
      },
      null,
      2
    )
  );
}

main()
  .catch((err) => {
    console.error('Diagnostic failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await mongoose.disconnect();
    } catch {
      // ignore disconnect errors
    }
  });
