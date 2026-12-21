'use strict';

const crypto = require('crypto');

/**
 * Generates a unique, sequential reference code for Job Applications.
 * Format: APID0001, APID0002, APID0003, ...
 *
 * @param {import('mongoose').Model} Model
 * @returns {Promise<string>}
 */
async function generateApplicationReference(Model) {
  let nextNum = 1;

  if (Model) {
    const existing = await Model.find({ referenceNumber: /^APID\d+$/i })
      .select('referenceNumber')
      .lean();

    for (const doc of existing) {
      const match = /^APID(\d+)$/i.exec(String(doc.referenceNumber || '').trim());
      if (match) {
        const parsed = Number.parseInt(match[1], 10);
        if (Number.isFinite(parsed) && parsed >= nextNum) {
          nextNum = parsed + 1;
        }
      }
    }

    // Safety loop in case of concurrent submissions
    for (let attempts = 0; attempts < 20; attempts += 1) {
      const candidate = `APID${String(nextNum).padStart(4, '0')}`;
      const taken = await Model.findOne({ referenceNumber: candidate }).select('_id').lean();
      if (!taken) return candidate;
      nextNum += 1;
    }
  }

  return `APID${String(nextNum).padStart(4, '0')}`;
}

/**
 * Generates a unique, collision-resistant reference code for Inquiries.
 * Format: UB-INQ-YYYY-XXXXXX
 *
 * @param {import('mongoose').Model} Model
 * @returns {Promise<string>}
 */
async function generateInquiryReference(Model) {
  const year = new Date().getFullYear();
  let ref = '';
  let exists = true;
  let attempts = 0;

  while (exists && attempts < 10) {
    attempts += 1;
    const randomSuffix = crypto.randomInt(100000, 999999).toString();
    ref = `UB-INQ-${year}-${randomSuffix}`;
    if (Model) {
      const match = await Model.findOne({ referenceNumber: ref }).select('_id');
      exists = Boolean(match);
    } else {
      exists = false;
    }
  }

  return ref;
}

module.exports = {
  generateApplicationReference,
  generateInquiryReference,
};
