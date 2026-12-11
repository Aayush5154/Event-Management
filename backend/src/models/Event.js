const mongoose = require('mongoose');

// The assignment names these four examples of a category.
const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

const eventSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    eventCode: {
      type: String,
      required: [true, 'Event code is required'],
      trim: true,
      // Stored in upper case, so "rock-001" and "ROCK-001" are the same code.
      uppercase: true,
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(', ')}`,
      },
    },
    dateTime: {
      type: Date,
      required: [true, 'Date and time is required'],
    },
    ticketPrice: {
      type: Number,
      required: [true, 'Ticket price is required'],
      min: [0, 'Ticket price cannot be negative'],
      validate: {
        validator: Number.isFinite,
        message: 'Ticket price must be a valid number',
      },
    },
    seatsAvailable: {
      type: Number,
      required: [true, 'Seats available is required'],
      min: [0, 'Seats available cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Seats available must be a whole number',
      },
    },
  },
  { timestamps: true }
);

// A database-level unique index is the final guard against two events with the
// same code, even when two requests arrive at the same moment.
eventSchema.index({ eventCode: 1 }, { unique: true });

eventSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Event = mongoose.model('Event', eventSchema);

module.exports = Event;
module.exports.CATEGORIES = CATEGORIES;
