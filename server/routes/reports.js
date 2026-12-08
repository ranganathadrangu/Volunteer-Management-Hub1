const express = require('express');
const Volunteer = require('../models/Volunteer');
const Assignment = require('../models/Assignment');
const { asyncHandler } = require('../utils');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(requireRole('admin'));

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const volunteers = await Volunteer.find().sort({ name: 1 }).lean();
    const ids = volunteers.map((item) => item._id);

    const stats = ids.length
      ? await Assignment.aggregate([
          { $match: { volunteer: { $in: ids }, status: { $ne: 'Cancelled' } } },
          {
            $group: {
              _id: '$volunteer',
              totalHours: {
                $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$hoursLogged', 0] },
              },
              assignmentCount: { $sum: 1 },
              completedCount: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
              scheduledCount: { $sum: { $cond: [{ $eq: ['$status', 'Scheduled'] }, 1, 0] } },
            },
          },
        ])
      : [];

    const map = new Map(stats.map((item) => [String(item._id), item]));

    const rows = volunteers.map((volunteer) => {
      const record = map.get(String(volunteer._id));
      const completedCount = record?.completedCount || 0;
      const scheduledCount = record?.scheduledCount || 0;
      return {
        ...volunteer,
        totalHours: record?.totalHours || 0,
        assignmentCount: record?.assignmentCount || 0,
        completedCount,
        scheduledCount,
        attendanceRate:
          completedCount + scheduledCount
            ? Math.round((completedCount / (completedCount + scheduledCount)) * 100)
            : 0,
      };
    });

    const totalHours = rows.reduce((sum, row) => sum + row.totalHours, 0);
    const completedDuties = rows.reduce((sum, row) => sum + row.completedCount, 0);
    const scheduledDuties = rows.reduce((sum, row) => sum + row.scheduledCount, 0);
    const certificatesReady = rows.filter((row) => row.totalHours >= 50).length;

    res.json({
      generatedAt: new Date(),
      totals: {
        volunteers: rows.length,
        activeVolunteers: rows.filter((row) => row.status === 'Active').length,
        totalHours,
        completedDuties,
        scheduledDuties,
        certificatesReady,
        attendanceRate:
          completedDuties + scheduledDuties
            ? Math.round((completedDuties / (completedDuties + scheduledDuties)) * 100)
            : 0,
      },
      volunteers: rows,
    });
  })
);

module.exports = router;
