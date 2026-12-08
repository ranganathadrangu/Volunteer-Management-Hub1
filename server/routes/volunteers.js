const express = require('express');
const Volunteer = require('../models/Volunteer');
const Assignment = require('../models/Assignment');
const { asyncHandler, escapeRegex, cleanSkills } = require('../utils');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

router.get(
  '/options',
  asyncHandler(async (req, res) => {
    const volunteers = await Volunteer.find({ status: 'Active' }).select('name status').sort({ name: 1 });
    res.json(volunteers);
  })
);

const withVolunteerStats = async (volunteers) => {
  const ids = volunteers.map((item) => item._id);
  if (!ids.length) return [];

  const stats = await Assignment.aggregate([
    { $match: { volunteer: { $in: ids }, status: { $ne: 'Cancelled' } } },
    {
      $group: {
        _id: '$volunteer',
        totalHours: {
          $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$hoursLogged', 0] },
        },
        assignmentCount: { $sum: 1 },
        completedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
        },
        scheduledCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Scheduled'] }, 1, 0] },
        },
      },
    },
  ]);

  const statMap = new Map(stats.map((item) => [String(item._id), item]));
  return volunteers.map((item) => {
    const record = statMap.get(String(item._id));
    return {
      ...item.toObject(),
      totalHours: record?.totalHours || 0,
      assignmentCount: record?.assignmentCount || 0,
      completedCount: record?.completedCount || 0,
      scheduledCount: record?.scheduledCount || 0,
    };
  });
};

router.get(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const { search = '', status, skill } = req.query;
    const filter = {};

    if (search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { name: pattern },
        { email: pattern },
        { city: pattern },
        { organization: pattern },
        { skills: pattern },
      ];
    }
    if (status && status !== 'All') filter.status = status;
    if (skill && skill !== 'All') filter.skills = new RegExp(`^${escapeRegex(skill)}$`, 'i');

    const volunteers = await Volunteer.find(filter).sort({ createdAt: -1 });
    res.json(await withVolunteerStats(volunteers));
  })
);

router.get(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const volunteer = await Volunteer.findById(req.params.id);
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });

    const assignments = await Assignment.find({ volunteer: volunteer._id })
      .populate('opportunity', 'title category date location status')
      .sort({ scheduledDate: -1 });

    const totalHours = assignments
      .filter((item) => item.status === 'Completed')
      .reduce((sum, item) => sum + (item.hoursLogged || 0), 0);

    res.json({
      ...volunteer.toObject(),
      assignments,
      totalHours,
      assignmentCount: assignments.filter((item) => item.status !== 'Cancelled').length,
    });
  })
);

router.post(
  '/',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const payload = {
      ...req.body,
      email: String(req.body.email || '').toLowerCase().trim(),
      skills: cleanSkills(req.body.skills),
    };
    const volunteer = await Volunteer.create(payload);
    res.status(201).json({
      ...volunteer.toObject(),
      totalHours: 0,
      assignmentCount: 0,
      completedCount: 0,
      scheduledCount: 0,
    });
  })
);

router.put(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const payload = {
      ...req.body,
      email: String(req.body.email || '').toLowerCase().trim(),
      skills: cleanSkills(req.body.skills),
    };
    const volunteer = await Volunteer.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    });
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });

    const [result] = await withVolunteerStats([volunteer]);
    res.json(result);
  })
);

router.delete(
  '/:id',
  requireRole('admin'),
  asyncHandler(async (req, res) => {
    const volunteer = await Volunteer.findById(req.params.id);
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });

    await Assignment.deleteMany({ volunteer: volunteer._id });
    await volunteer.deleteOne();
    res.json({ message: 'Volunteer and related assignments deleted' });
  })
);

module.exports = router;


