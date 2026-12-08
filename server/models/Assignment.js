const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema(
  {
    volunteer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Volunteer',
      required: true,
    },
    opportunity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Opportunity',
      required: true,
    },
    duty: {
      type: String,
      required: [true, 'Duty is required'],
      trim: true,
      maxlength: [200, 'Duty must be 200 characters or fewer'],
    },
    group: {
      type: String,
      trim: true,
      default: '',
    },
    shiftName: {
      type: String,
      trim: true,
      default: '',
    },
    scheduledDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    scheduledHours: {
      type: Number,
      min: 0,
      default: 3,
    },
    hoursLogged: {
      type: Number,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: ['Scheduled', 'Completed', 'Cancelled'],
      default: 'Scheduled',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

assignmentSchema.index({ volunteer: 1, opportunity: 1 });
assignmentSchema.index({ status: 1, scheduledDate: 1 });

module.exports = mongoose.model('Assignment', assignmentSchema);
