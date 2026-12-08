const express = require('express');
const Volunteer = require('../models/Volunteer');
const Opportunity = require('../models/Opportunity');
const Assignment = require('../models/Assignment');
const { asyncHandler } = require('../utils');

const router = express.Router();

const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const startOfSixMonths = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      volunteerCount,
      activeVolunteerCount,
      openOpportunities,
      upcomingShifts,
      totalAssignments,
      completedCount,
      monthHoursResult,
      totalHoursResult,
      startThisMonthResult,
      startLastMonthResult,
      opportunityStatusRaw,
      monthlyRaw,
      topVolunteersRaw,
      upcomingAssignments,
      recentVolunteers,
      recentOpportunities,
      recentAssignments,
    ] = await Promise.all([
      Volunteer.countDocuments(),
      Volunteer.countDocuments({ status: 'Active' }),
      Opportunity.countDocuments({ status: 'Open', date: { $gte: startOfToday } }),
      Assignment.countDocuments({ status: 'Scheduled', scheduledDate: { $gte: startOfToday } }),
      Assignment.countDocuments({ status: { $ne: 'Cancelled' } }),
      Assignment.countDocuments({ status: 'Completed' }),
      Assignment.aggregate([
        {
          $match: {
            status: 'Completed',
            completedAt: { $gte: startOfThisMonth },
          },
        },
        { $group: { _id: null, hours: { $sum: '$hoursLogged' } } },
      ]),
      Assignment.aggregate([
        { $match: { status: 'Completed' } },
        { $group: { _id: null, hours: { $sum: '$hoursLogged' } } },
      ]),
      Assignment.aggregate([
        {
          $match: {
            status: 'Completed',
            completedAt: { $gte: startOfThisMonth },
          },
        },
        { $group: { _id: null, hours: { $sum: '$hoursLogged' } } },
      ]),
      Assignment.aggregate([
        {
          $match: {
            status: 'Completed',
            completedAt: { $gte: startOfLastMonth, $lt: startOfThisMonth },
          },
        },
        { $group: { _id: null, hours: { $sum: '$hoursLogged' } } },
      ]),
      Opportunity.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Assignment.aggregate([
        {
          $match: {
            status: 'Completed',
            completedAt: { $gte: startOfSixMonths },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m', date: '$completedAt' },
            },
            hours: { $sum: '$hoursLogged' },
          },
        },
      ]),
      Assignment.aggregate([
        { $match: { status: 'Completed' } },
        { $group: { _id: '$volunteer', hours: { $sum: '$hoursLogged' }, shifts: { $sum: 1 } } },
        { $sort: { hours: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'volunteers',
            localField: '_id',
            foreignField: '_id',
            as: 'volunteer',
          },
        },
        { $unwind: '$volunteer' },
        {
          $project: {
            _id: 0,
            id: '$_id',
            hours: 1,
            shifts: 1,
            name: '$volunteer.name',
            email: '$volunteer.email',
            city: '$volunteer.city',
          },
        },
      ]),
      Assignment.find({ status: 'Scheduled', scheduledDate: { $gte: startOfToday } })
        .populate('volunteer', 'name email')
        .populate('opportunity', 'title location date startTime endTime')
        .sort({ scheduledDate: 1 })
        .limit(5),
      Volunteer.find().sort({ createdAt: -1 }).limit(4).select('name createdAt'),
      Opportunity.find().sort({ createdAt: -1 }).limit(4).select('title createdAt'),
      Assignment.find()
        .populate('volunteer', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .select('duty status createdAt volunteer'),
    ]);

    const monthly = [];
    for (let index = 5; index >= 0; index -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
      const key = monthKey(date);
      const match = monthlyRaw.find((item) => item._id === key);
      monthly.push({
        key,
        label: date.toLocaleString('en-US', { month: 'short' }),
        hours: match?.hours || 0,
      });
    }

    const monthlyHours = monthHoursResult[0]?.hours || 0;
    const lastMonthHours = startLastMonthResult[0]?.hours || 0;
    const hoursChange = lastMonthHours
      ? Math.round(((monthlyHours - lastMonthHours) / lastMonthHours) * 100)
      : monthlyHours > 0
        ? 100
        : 0;

    const opportunityStatus = { Open: 0, Filled: 0, Closed: 0 };
    opportunityStatusRaw.forEach((item) => {
      if (item._id in opportunityStatus) opportunityStatus[item._id] = item.count;
    });

    const activity = [
      ...recentVolunteers.map((item) => ({
        id: `volunteer-${item._id}`,
        type: 'volunteer',
        title: `${item.name} joined the volunteer network`,
        meta: 'New registration',
        date: item.createdAt,
      })),
      ...recentOpportunities.map((item) => ({
        id: `opportunity-${item._id}`,
        type: 'opportunity',
        title: item.title,
        meta: 'Opportunity published',
        date: item.createdAt,
      })),
      ...recentAssignments.map((item) => ({
        id: `assignment-${item._id}`,
        type: 'assignment',
        title: item.volunteer?.name
          ? `${item.volunteer.name} · ${item.duty}`
          : item.duty,
        meta: `Duty ${item.status.toLowerCase()}`,
        date: item.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 7);

    res.json({
      volunteers: volunteerCount,
      activeVolunteers: activeVolunteerCount,
      openOpportunities,
      upcomingShifts,
      totalAssignments,
      completedCount,
      totalHours: totalHoursResult[0]?.hours || 0,
      hoursThisMonth: monthlyHours,
      hoursChange,
      completionRate: totalAssignments ? Math.round((completedCount / totalAssignments) * 100) : 0,
      monthlyHours: monthly,
      opportunityStatus,
      topVolunteers: topVolunteersRaw,
      upcomingAssignments,
      recentActivity: activity,
    });
  })
);

module.exports = router;
