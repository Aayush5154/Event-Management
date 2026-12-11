const mongoose = require('mongoose');

const BOOKING_STATUSES = ['confirmed', 'cancelled'];

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event is required'],
      index: true,
    },
    tickets: {
      type: Number,
      required: [true, 'Tickets are required'],
      min: [1, 'Tickets must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Tickets must be a whole number',
      },
    },
    // Price per ticket at booking time multiplied by the number of tickets.
    // It is copied on purpose: a later price change must not change an old bill.
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      min: [0, 'Total price cannot be negative'],
      validate: {
        validator: Number.isFinite,
        message: 'Total price must be a valid number',
      },
    },
    bookingDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: BOOKING_STATUSES,
        message: `Status must be one of: ${BOOKING_STATUSES.join(', ')}`,
      },
      default: 'confirmed',
    },
  },
  { timestamps: true }
);

// "My bookings" is always read newest first, so the index matches that query.
bookingSchema.index({ user: 1, createdAt: -1 });

bookingSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = Booking;
module.exports.BOOKING_STATUSES = BOOKING_STATUSES;
