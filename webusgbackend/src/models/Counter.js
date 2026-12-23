'use strict';

const mongoose = require('mongoose');

/**
 * Persistent atomic sequence counter for unlimited incrementing IDs (e.g. APID0001 -> APID9999 -> APID10000 -> ...).
 * Preserves sequence continuity even if records are deleted.
 */
const counterSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    seq: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    versionKey: false,
    timestamps: true,
  }
);

module.exports = mongoose.model('Counter', counterSchema);
