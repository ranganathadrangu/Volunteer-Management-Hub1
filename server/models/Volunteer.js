const mongoose = require('mongoose');

const volunteerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [80, 'Name must be 80 characters or fewer'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    organization: {
      type: String,
      trim: true,
      maxlength: [120, 'Organization must be 120 characters or fewer'],
      default: '',
    },
    skills: {
      type: [String],
      default: [],
    },
    availability: {
      type: String,
      enum: ['Weekdays', 'Weekends', 'Evenings', 'Flexible'],
      default: 'Flexible',
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

volunteerSchema.index({ name: 'text', email: 'text', city: 'text' });

module.exports = mongoose.model('Volunteer', volunteerSchema);
