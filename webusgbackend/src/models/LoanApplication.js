'use strict';

const mongoose = require('mongoose');

const loanApplicationSchema = new mongoose.Schema(
  {
    appNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, 'Applicant full name is required'],
      trim: true,
      maxlength: 160,
    },
    idNumber: {
      type: String,
      required: [true, 'National ID number is required'],
      trim: true,
      match: [/^\d{16}$/, 'National ID must be exactly 16 numeric digits'],
    },
    phone: {
      type: String,
      required: [true, 'Telephone number is required'],
      trim: true,
      maxlength: 40,
    },
    sector: {
      type: String,
      required: true,
      trim: true,
      default: 'Gakenke',
    },
    type: {
      type: String,
      trim: true,
      default: 'compulsory_savings',
    },
    productName: {
      type: String,
      trim: true,
      default: '',
    },
    occupation: {
      type: String,
      trim: true,
      default: '',
      maxlength: 160,
    },
    amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    tenureMonths: {
      type: Number,
      default: null,
    },
    monthlyPayment: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    reviewNotes: {
      type: String,
      trim: true,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

loanApplicationSchema.set('toJSON', {
  virtuals: true,
  transform(_doc, ret) {
    ret.id = String(ret._id);
    ret.date = ret.createdAt ? new Date(ret.createdAt).toLocaleDateString('en-GB') : '';
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('LoanApplication', loanApplicationSchema);
