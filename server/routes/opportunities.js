const express = require('express');
const Opportunity = require('../models/Opportunity');
const Assignment = require('../models/Assignment');
const Volunteer = require('../models/Volunteer');
const { asyncHandler, escapeRegex, cleanSkills } = require('../utils');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

const cleanList = (value) => {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value === 'string') return value.split(/\r?\n|,/).map((v) => v.trim()).filter(Boolean);
  return [];
};

const cleanShifts = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((s) => ({
      name: String(s?.name || '').trim(),
      date: s?.date ? new Date(s.date) : null,
      startTime: String(s?.startTime || '').trim(),
      endTime: String(s?.endTime || '').trim(),
      slots: Math.max(1, Number(s?.slots) || 1),
    }))
    .filter((s) => s.name || s.startTime || s.endTime || s.date);
};

const canManageOpportunity = (req, opportunity) =>
  req.user.role === 'admin' || String(opportunity.createdBy || '') === String(req.user._id);

const withAssignmentCounts = async (opportunities) => {
  const ids = opportunities.map((item) => item._id);
  if (!ids.length) return [];

  const counts = await Assignment.aggregate([
    {
      $match: {
        opportunity: { $in: ids },
        status: { $ne: 'Cancelled' },
      },
    },
    { $group: { _id: '$opportunity', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(counts.map((item) => [String(item._id), item.count]));
  return opportunities.map((item) => ({
    ...item.toObject(),
    assignedCount: countMap.get(String(item._id)) || 0,
  }));
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search = '', status, category } = req.query;
    const filter = {};

    if (search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: pattern }, { description: pattern }, { location: pattern }, { organizer: pattern }];
    }
    if (status && status !== 'All') filter.status = status;
    if (category && category !== 'All') filter.category = category;

    const opportunities = await Opportunity.find(filter).sort({ date: 1, createdAt: -1 });
    const result = await withAssignmentCounts(opportunities);

    let appliedIds = new Set();
    if (req.user.role === 'volunteer' && req.user.volunteer) {
      const applied = await Assignment.find({
        volunteer: req.user.volunteer,
        status: { $ne: 'Cancelled' },
      }).select('opportunity');
      appliedIds = new Set(applied.map((item) => String(item.opportunity)));
    }

    return res.json(
      result.map((item) => ({
        ...item,
        viewerApplied: appliedIds.has(String(item._id)),
        canManage: req.user.role === 'admin' || String(item.createdBy || '') === String(req.user._id),
      }))
    );
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const opportunity = await Opportunity.findById(req.params.id);
    if (!opportunity) return res.status(404).json({ message: 'Opportunity not found' });

    const assignments = await Assignment.find({ opportunity: opportunity._id })
      .populate('volunteer', 'name email phone')
      .sort({ scheduledDate: 1 });

    let viewerApplied = false;
    if (req.user.role === 'volunteer' && req.user.volunteer) {
      viewerApplied = assignments.some(
        (item) => String(item.volunteer?._id || item.volunteer) === String(req.user.volunteer)
      );
    }

    res.json({
      ...opportunity.toObject(),
      assignments,
      assignedCount: assignments.filter((item) => item.status !== 'Cancelled').length,
      viewerApplied,
      canManage: canManageOpportunity(req, opportunity),
    });
  })
);

router.post(
  '/:id/apply',
  requireRole('volunteer'),
  asyncHandler(async (req, res) => {
    const opportunity = await Opportunity.findById(req.params.id);
    if (!opportunity) return res.status(404).json({ message: 'Opportunity not found' });
    if (opportunity.status !== 'Open') {
      return res.status(400).json({ message: 'This opportunity is not accepting applications' });
    }
    if (!req.user.volunteer) {
      return res.status(400).json({ message: 'Your volunteer profile is not ready yet' });
    }

    const volunteer = await Volunteer.findById(req.user.volunteer);
    if (!volunteer) return res.status(404).json({ message: 'Volunteer profile not found' });
    if (volunteer.status === 'Inactive') {
      return res.status(400).json({ message: 'Inactive volunteers cannot apply to new opportunities' });
    }

    const existing = await Assignment.findOne({
      volunteer: volunteer._id,
      opportunity: opportunity._id,
      status: { $ne: 'Cancelled' },
    });
    if (existing) {
      return res.status(409).json({ message: 'You have already applied to this opportunity' });
    }

    const assigned = await Assignment.countDocuments({
      opportunity: opportunity._id,
      status: { $ne: 'Cancelled' },
    });
    if (assigned >= opportunity.slots) {
      return res.status(400).json({ message: 'All volunteer slots for this opportunity are filled' });
    }

    const assignment = await Assignment.create({
      volunteer: volunteer._id,
      opportunity: opportunity._id,
      duty: String(req.body.duty || 'Volunteer support').trim(),
      scheduledDate: opportunity.date,
      scheduledHours: opportunity.hours,
      status: 'Scheduled',
      notes: '',
    });

    if (assigned + 1 >= opportunity.slots) {
      opportunity.status = 'Filled';
      await opportunity.save();
    }

    const populated = await Assignment.findById(assignment._id)
      .populate('volunteer', 'name email phone')
      .populate('opportunity', 'title category date location mode slots status');

    res.status(201).json(populated);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const payload = {
      ...req.body,
      skills: cleanSkills(req.body.skills),
      duties: cleanList(req.body.duties),
      groups: cleanList(req.body.groups),
      shifts: cleanShifts(req.body.shifts),
      createdBy: req.user._id,
      organizer: String(req.body.organizer || req.user.name || 'Kinetik Code Community Team').trim(),
    };
    const opportunity = await Opportunity.create(payload);
    res.status(201).json({ ...opportunity.toObject(), assignedCount: 0, canManage: true });
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const opportunity = await Opportunity.findById(req.params.id);
    if (!opportunity) return res.status(404).json({ message: 'Opportunity not found' });
    if (!canManageOpportunity(req, opportunity)) {
      return res.status(403).json({ message: 'You do not have access to edit this opportunity' });
    }

    const payload = {
      ...req.body,
      skills: cleanSkills(req.body.skills),
      duties: cleanList(req.body.duties),
      groups: cleanList(req.body.groups),
      shifts: cleanShifts(req.body.shifts),
    };
    delete payload.createdBy;
    Object.assign(opportunity, payload);
    await opportunity.save();

    const assignedCount = await Assignment.countDocuments({
      opportunity: opportunity._id,
      status: { $ne: 'Cancelled' },
    });
    res.json({ ...opportunity.toObject(), assignedCount, canManage: true });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const opportunity = await Opportunity.findById(req.params.id);
    if (!opportunity) return res.status(404).json({ message: 'Opportunity not found' });
    if (!canManageOpportunity(req, opportunity)) {
      return res.status(403).json({ message: 'You do not have access to delete this opportunity' });
    }

    await Assignment.deleteMany({ opportunity: opportunity._id });
    await opportunity.deleteOne();
    res.json({ message: 'Opportunity and related assignments deleted' });
  })
);

module.exports = router;
