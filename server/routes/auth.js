const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Volunteer = require('../models/Volunteer');
const Assignment = require('../models/Assignment');
const { asyncHandler } = require('../utils');
const { COOKIE_NAME, requireAuth } = require('../middleware/auth');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'kinetik-dev-secret-change-me';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const MAX_RECOVERY_ATTEMPTS = 2;

const normalizePhone = (value) => String(value || '').replace(/[^\d+]/g, '').trim();
const normalizeAnswer = (value) => String(value || '').trim().toLowerCase();
const normalizeDob = (value) => String(value || '').trim();

async function getVolunteerContext(user) {
  if (!user.volunteer) return { volunteer: null, summary: null };
  const volunteer = await Volunteer.findById(user.volunteer).lean();
  if (!volunteer) return { volunteer: null, summary: null };

  const [result] = await Assignment.aggregate([
    { $match: { volunteer: volunteer._id, status: { $ne: 'Cancelled' } } },
    {
      $group: {
        _id: null,
        totalHours: {
          $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$hoursLogged', 0] },
        },
        assignmentCount: { $sum: 1 },
        completedCount: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
        scheduledCount: { $sum: { $cond: [{ $eq: ['$status', 'Scheduled'] }, 1, 0] } },
      },
    },
  ]);

  return {
    volunteer,
    summary: {
      totalHours: result?.totalHours || 0,
      assignmentCount: result?.assignmentCount || 0,
      completedCount: result?.completedCount || 0,
      scheduledCount: result?.scheduledCount || 0,
    },
  };
}

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  organization: user.organization,
  role: user.role,
  volunteerId: user.volunteer,
});

const issueSession = (res, user) => {
  const token = jwt.sign({ sub: user._id.toString(), role: user.role }, JWT_SECRET, {
    expiresIn: '7d',
  });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PRODUCTION,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
};

const findAccount = async (identifier, extra = '') => {
  const raw = String(identifier || '').trim();
  if (!raw) return null;
  const email = raw.toLowerCase();
  const query = User.findOne(EMAIL_PATTERN.test(email) ? { email } : { phone: normalizePhone(raw) });
  return extra ? query.select(extra) : query;
};

const hasRecoverySetup = (user) =>
  Boolean(user?.dateOfBirth && user?.fatherNameHash && user?.motherNameHash && user?.birthPlaceHash);

const recoveryMatches = async (user, payload) => {
  const dob = normalizeDob(payload.dateOfBirth);
  const father = normalizeAnswer(payload.fatherName);
  const mother = normalizeAnswer(payload.motherName);
  const birthPlace = normalizeAnswer(payload.birthPlace);
  if (!dob || !father || !mother || !birthPlace) return false;
  if (dob !== normalizeDob(user.dateOfBirth)) return false;
  const [fatherOk, motherOk, placeOk] = await Promise.all([
    bcrypt.compare(father, user.fatherNameHash),
    bcrypt.compare(mother, user.motherNameHash),
    bcrypt.compare(birthPlace, user.birthPlaceHash),
  ]);
  return fatherOk && motherOk && placeOk;
};

const deleteAccount = async (user) => {
  if (user.volunteer) {
    await Assignment.deleteMany({ volunteer: user.volunteer });
    await Volunteer.deleteOne({ _id: user.volunteer });
  }
  await User.deleteOne({ _id: user._id });
};

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').toLowerCase().trim();
    const phone = normalizePhone(req.body.phone);
    const organization = String(req.body.organization || '').trim();
    const password = String(req.body.password || '');
    const dateOfBirth = normalizeDob(req.body.dateOfBirth);
    const fatherName = normalizeAnswer(req.body.fatherName);
    const motherName = normalizeAnswer(req.body.motherName);
    const birthPlace = normalizeAnswer(req.body.birthPlace);

    if (name.length < 2) return res.status(400).json({ message: 'Please enter your full name' });
    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (phone.replace(/\D/g, '').length < 8) {
      return res.status(400).json({ message: 'Please enter a valid mobile number' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }
    if (!dateOfBirth || !fatherName || !motherName || !birthPlace) {
      return res.status(400).json({ message: 'Please fill all security questions (DOB, father, mother, birth place)' });
    }

    const emailOwner = await User.findOne({ email });
    if (emailOwner) {
      return res.status(409).json({ message: 'An account with this email already exists. Sign in instead.' });
    }
    const phoneOwner = await User.findOne({ phone });
    if (phoneOwner) {
      return res.status(409).json({ message: 'An account with this phone number already exists. Sign in instead.' });
    }

    const user = await User.create({
      name,
      email,
      phone,
      organization,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'volunteer',
      dateOfBirth,
      fatherNameHash: await bcrypt.hash(fatherName, 10),
      motherNameHash: await bcrypt.hash(motherName, 10),
      birthPlaceHash: await bcrypt.hash(birthPlace, 10),
      recoveryAttempts: 0,
    });

    if (!user.volunteer) {
      let volunteer = await Volunteer.findOne({ email: user.email });
      if (!volunteer && phone) volunteer = await Volunteer.findOne({ phone });
      if (volunteer) {
        volunteer.name = user.name || volunteer.name;
        volunteer.email = user.email || volunteer.email;
        volunteer.phone = user.phone || volunteer.phone;
        volunteer.organization = user.organization || volunteer.organization;
        await volunteer.save();
      } else {
        volunteer = await Volunteer.create({
          name: user.name,
          email: user.email,
          phone: user.phone,
          organization: user.organization,
          joinedAt: new Date(),
        });
      }
      user.volunteer = volunteer._id;
      await user.save();
    }

    issueSession(res, user);
    const context = await getVolunteerContext(user);
    return res.status(201).json({ user: publicUser(user), ...context });
  })
);

// OTP verification removed: registration and login are password-based.

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const identifier = String(req.body.identifier || req.body.email || req.body.phone || '').trim();
    const password = String(req.body.password || '');
    if (!identifier || !password) {
      return res.status(400).json({ message: 'Email/phone and password are required' });
    }

    const user = await findAccount(identifier, '+passwordHash');
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

    user.lastLoginAt = new Date();
    await user.save();
    issueSession(res, user);

    const context = await getVolunteerContext(user);
    return res.json({ user: publicUser(user), ...context });
  })
);

router.post(
  '/recover',
  asyncHandler(async (req, res) => {
    const identifier = String(req.body.identifier || '').trim();
    const newPassword = String(req.body.newPassword || '');
    if (!identifier) return res.status(400).json({ message: 'Email or phone is required' });
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters' });
    }

    const user = await findAccount(identifier, '+passwordHash +fatherNameHash +motherNameHash +birthPlaceHash');
    if (!user) return res.status(404).json({ message: 'Account not found' });
    if (user.role === 'admin' || !hasRecoverySetup(user)) {
      return res.status(400).json({ message: 'Password recovery is not available for this account. Please contact admin.' });
    }

    const ok = await recoveryMatches(user, req.body);
    if (!ok) {
      user.recoveryAttempts = (user.recoveryAttempts || 0) + 1;
      const attemptsLeft = MAX_RECOVERY_ATTEMPTS - user.recoveryAttempts;
      if (user.recoveryAttempts >= MAX_RECOVERY_ATTEMPTS) {
        await deleteAccount(user);
        return res.status(403).json({
          message: 'Security answers incorrect. Account deleted after 2 failed attempts. Please create a new account.',
          code: 'account_deleted',
        });
      }
      await user.save();
      return res.status(400).json({
        message: `Security answers incorrect. ${attemptsLeft} attempt left. If you fail again, your account will be deleted.`,
        attemptsLeft,
      });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.recoveryAttempts = 0;
    user.lastLoginAt = new Date();
    await user.save();
    issueSession(res, user);
    const context = await getVolunteerContext(user);
    return res.json({ message: 'Password updated successfully', user: publicUser(user), ...context });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const context = await getVolunteerContext(req.user);
    res.json({ user: publicUser(req.user), ...context });
  })
);

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: 'lax', secure: IS_PRODUCTION, path: '/' });
  res.json({ message: 'Signed out' });
});

module.exports = router;
