const jwt = require('jsonwebtoken');
const User = require('../models/User');

const COOKIE_NAME = 'kinetik_session';

const tokenFromRequest = (req) => {
  if (req.cookies?.[COOKIE_NAME]) return req.cookies[COOKIE_NAME];
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7);
  return null;
};

const requireAuth = async (req, res, next) => {
  const token = tokenFromRequest(req);
  if (!token) return res.status(401).json({ message: 'Please sign in to continue' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'kinetik-dev-secret-change-me');
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ message: 'Your session is no longer valid' });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Please sign in to continue' });
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'You do not have access to this action' });
  }
  return next();
};

module.exports = { COOKIE_NAME, requireAuth, requireRole };
