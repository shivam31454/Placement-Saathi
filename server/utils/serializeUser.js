/**
 * Explicitly serializes a User document into a safe client payload.
 * Never exposes password hashes, reset tokens, or expired/unauthorized verification codes.
 */
function serializeSafeUser(user) {
  if (!user) return null;

  const isVerified = Boolean(user.leetcodeVerified && user.leetcodeUsername);
  const pendingExpiry = user.leetcodeVerificationExpiry
    ? new Date(user.leetcodeVerificationExpiry)
    : null;
  const hasValidPending = Boolean(
    !isVerified &&
      user.leetcodePendingUsername &&
      user.leetcodeVerificationCode &&
      pendingExpiry &&
      !Number.isNaN(pendingExpiry.getTime()) &&
      pendingExpiry.getTime() > Date.now()
  );

  const leetcodeStatus = isVerified
    ? 'verified'
    : hasValidPending
    ? 'pending'
    : 'none';

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    leetcodeStatus,
    leetcodeUsername: leetcodeStatus === 'verified' ? user.leetcodeUsername : null,
    leetcodePending:
      leetcodeStatus === 'pending'
        ? {
            username: user.leetcodePendingUsername,
            code: user.leetcodeVerificationCode,
            expiresAt: pendingExpiry.toISOString(),
          }
        : null,
    leetcodeResetNotice: Boolean(user.leetcodeResetNotice),
  };
}

module.exports = serializeSafeUser;
