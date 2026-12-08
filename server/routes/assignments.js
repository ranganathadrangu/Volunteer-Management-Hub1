const express = require('express');
const Assignment = require('../models/Assignment');
const Volunteer = require('../models/Volunteer');
const Opportunity = require('../models/Opportunity');
const { asyncHandler, escapeRegex } = require('../utils');
const { requireRole } = require('../middleware/auth');

const canManageOpportunity = (user, opportunity) =>
  user.role === 'admin' || String(opportunity?.createdBy || '') === String(user._id);

const router = express.Router();

const populateAssignment = (query) =>
  query
    .populate('volunteer', 'name email phone city')
    .populate('opportunity', 'title category date location mode slots status createdBy');

const assertCapacity = async (opportunityId, excludeAssignmentId = null) => {
  const opportunity = await Opportunity.findById(opportunityId);
  if (!opportunity) {
    const error = new Error('Opportunity not found');
    error.status = 404;
    throw error;
  }

  const filter = { opportunity: opportunity._id, status: { $ne: 'Cancelled' } };
  if (excludeAssignmentId) filter._id = { $ne: excludeAssignmentId };
  const assigned = await Assignment.countDocuments(filter);

  if (opportunity.status === 'Closed') {
    const error = new Error('This opportunity is closed and cannot accept new assignments');
    error.status = 400;
    throw error;
  }
  if (assigned >= opportunity.slots) {
    const error = new Error('All volunteer slots for this opportunity are filled');
    error.status = 400;
    throw error;
  }

  return opportunity;
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status, volunteer, opportunity, search = '' } = req.query;
    const filter = {};

    if (status && status !== 'All') filter.status = status;
    if (req.user.role === 'volunteer') {
      filter.volunteer = req.user.volunteer;
    } else if (volunteer) {
      filter.volunteer = volunteer;
    }
    if (opportunity) filter.opportunity = opportunity;

    if (search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      const volunteers = await Volunteer.find({ name: pattern }).select('_id');
      filter.$or = [{ duty: pattern }, { volunteer: { $in: volunteers.map((item) => item._id) } }];
    }

    const assignments = await populateAssignment(
      Assignment.find(filter).sort({ scheduledDate: -1, createdAt: -1 })
    );
    res.json(assignments);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const assignment = await populateAssignment(Assignment.findById(req.params.id));
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (
      req.user.role === 'volunteer' &&
      String(assignment.volunteer?._id || assignment.volunteer) !== String(req.user.volunteer)
    ) {
      return res.status(403).json({ message: 'You do not have access to this duty' });
    }
    res.json(assignment);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { volunteer: volunteerId, opportunity: opportunityId, duty } = req.body;
    if (!volunteerId || !opportunityId || !duty) {
      return res.status(400).json({ message: 'Volunteer, opportunity, and duty are required' });
    }

    const volunteer = await Volunteer.findById(volunteerId);
    if (!volunteer) return res.status(404).json({ message: 'Volunteer not found' });
    if (volunteer.status === 'Inactive') {
      return res.status(400).json({ message: 'Inactive volunteers cannot be assigned new duties' });
    }

    const opportunity = await assertCapacity(opportunityId);
    if (!canManageOpportunity(req.user, opportunity)) {
      return res.status(403).json({ message: 'Only the opportunity creator or admin can assign duties' });
    }
    const status = ['Scheduled', 'Completed', 'Cancelled'].includes(req.body.status)
      ? req.body.status
      : 'Scheduled';
    const scheduledHours = Number(
      req.body.scheduledHours !== undefined ? req.body.scheduledHours : opportunity.hours
    );

    const assignment = await Assignment.create({
      volunteer: volunteer._id,
      opportunity: opportunity._id,
      duty: String(duty).trim(),
      group: String(req.body.group || '').trim(),
      shiftName: String(req.body.shiftName || '').trim(),
      scheduledDate: req.body.scheduledDate || opportunity.date,
      scheduledHours: Number.isFinite(scheduledHours) ? Math.max(0, scheduledHours) : opportunity.hours,
      hoursLogged:
        status === 'Completed'
          ? Number(req.body.hoursLogged ?? scheduledHours) || scheduledHours
          : Number(req.body.hoursLogged) || 0,
      status,
      notes: req.body.notes || '',
      completedAt: status === 'Completed' ? new Date() : null,
    });

    const populated = await populateAssignment(Assignment.findById(assignment._id));
    res.status(201).json(populated);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    const ownerOpp = await Opportunity.findById(assignment.opportunity).select('createdBy');
    if (!canManageOpportunity(req.user, ownerOpp)) {
      return res.status(403).json({ message: 'Only the opportunity creator or admin can edit this duty' });
    }

    const nextStatus = req.body.status || assignment.status;

    if (nextStatus !== 'Cancelled' && assignment.status === 'Cancelled') {
      await assertCapacity(req.body.opportunity || assignment.opportunity, assignment._id);
    }

    assignment.duty = req.body.duty !== undefined ? String(req.body.duty).trim() : assignment.duty;
    assignment.group = req.body.group !== undefined ? String(req.body.group).trim() : assignment.group;
    assignment.shiftName = req.body.shiftName !== undefined ? String(req.body.shiftName).trim() : assignment.shiftName;
    assignment.volunteer = req.body.volunteer || assignment.volunteer;
    assignment.opportunity = req.body.opportunity || assignment.opportunity;
    assignment.scheduledDate = req.body.scheduledDate || assignment.scheduledDate;
    assignment.scheduledHours =
      req.body.scheduledHours !== undefined
        ? Math.max(0, Number(req.body.scheduledHours) || 0)
        : assignment.scheduledHours;
    assignment.notes = req.body.notes !== undefined ? req.body.notes : assignment.notes;
    assignment.status = nextStatus;

    if (nextStatus === 'Completed') {
      const suppliedHours = Number(req.body.hoursLogged);
      assignment.hoursLogged = Number.isFinite(suppliedHours) && suppliedHours >= 0
        ? suppliedHours
        : assignment.hoursLogged || assignment.scheduledHours;
      assignment.completedAt = assignment.completedAt || new Date();
    } else {
      assignment.completedAt = null;
      if (req.body.hoursLogged !== undefined) {
        assignment.hoursLogged = Math.max(0, Number(req.body.hoursLogged) || 0);
      }
    }

    await assignment.save();
    const populated = await populateAssignment(Assignment.findById(assignment._id));
    res.json(populated);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    const ownerOpp = await Opportunity.findById(assignment.opportunity).select('createdBy');
    if (!canManageOpportunity(req.user, ownerOpp)) {
      return res.status(403).json({ message: 'Only the opportunity creator or admin can delete this duty' });
    }
    await assignment.deleteOne();
    res.json({ message: 'Assignment deleted' });
  })
);

module.exports = router;






