const mongoose = require('mongoose');

const shiftSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    date: { type: Date, default: null },
    startTime: { type: String, default: '' },
    endTime: { type: String, default: '' },
    slots: { type: Number, min: 1, default: 1 },
  },
  { _id: false }
);

const opportunitySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title must be 120 characters or fewer'],
    },
    category: {
      type: String,
      required: true,
      enum: ['Community', 'Environment', 'Education', 'Health', 'Animals', 'Food Security', 'Arts & Culture'],
      default: 'Community',
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1200, 'Description must be 1200 characters or fewer'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    mode: {
      type: String,
      enum: ['On-site', 'Remote', 'Hybrid'],
      default: 'On-site',
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    startTime: {
      type: String,
      default: '09:00',
    },
    endTime: {
      type: String,
      default: '12:00',
    },
    slots: {
      type: Number,
      required: true,
      min: [1, 'There must be at least one slot'],
      default: 10,
    },
    hours: {
      type: Number,
      required: true,
      min: [0.5, 'Hours must be at least 0.5'],
      default: 3,
    },
    skills: {
      type: [String],
      default: [],
    },
    duties: {
      type: [String],
      default: [],
    },
    groups: {
      type: [String],
      default: [],
    },
    shifts: {
      type: [shiftSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    status: {
      type: String,
      enum: ['Open', 'Filled', 'Closed'],
      default: 'Open',
    },
    organizer: {
      type: String,
      trim: true,
      default: 'Kinetik Code Community Team',
    },
  },
  { timestamps: true }
);

opportunitySchema.index({ date: 1, status: 1 });
opportunitySchema.index({ createdBy: 1 });

module.exports = mongoose.model('Opportunity', opportunitySchema);
