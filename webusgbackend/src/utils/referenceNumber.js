'use strict';

const crypto = require('crypto');
const Counter = require('../models/Counter');

const APPLICANT_COUNTER_ID = 'applicant_apid';

/**
 * Formats a positive integer into an APID code with a minimum of 4 digits
 * and unlimited growth beyond 9999 (e.g. APID0001 -> APID9999 -> APID10000 -> ...).
 *
 * @param {number|bigint} num
 * @returns {string}
 */
function formatApplicantId(num) {
  const digits = typeof num === 'bigint' ? num.toString() : String(Math.floor(num));
  return `APID${digits.padStart(4, '0')}`;
}

/**
 * Finds the highest existing numeric APID suffix in the Applicant collection.
 * Uses BigInt for safe comparison of arbitrarily long digit sequences.
 *
 * @param {import('mongoose').Model} Model
 * @returns {Promise<bigint>}
 */
async function getHighestExistingApid(Model) {
  if (!Model) return 0n;

  const existing = await Model.find({ referenceNumber: /^APID\d+$/i })
    .select('referenceNumber')
    .lean();

  let highest = 0n;
  for (const doc of existing) {
    const match = /^APID(\d+)$/i.exec(String(doc.referenceNumber || '').trim());
    if (!match) continue;
    const parsed = BigInt(match[1]);
    if (parsed > highest) {
      highest = parsed;
    }
  }

  return highest;
}

/**
 * Generates a unique, atomic, unlimited-increment reference code for Job Applications.
 * Format: APID0001, APID0002, ..., APID9999, APID10000, APID10001, ...
 * Never resets or stops at 4 digits, and never reuses deleted applicant IDs.
 *
 * @param {import('mongoose').Model} Model
 * @returns {Promise<string>}
 */
async function generateApplicationReference(Model) {
  if (!Model) {
    return formatApplicantId(1);
  }

  const highestExisting = await getHighestExistingApid(Model);

  // If the highest existing ID ever exceeds JS safe integer range, continue strictly with BigInt
  if (highestExisting >= BigInt(Number.MAX_SAFE_INTEGER)) {
    let candidateNum = highestExisting + 1n;
    while (true) {
      const candidate = formatApplicantId(candidateNum);
      const taken = await Model.findOne({ referenceNumber: candidate }).select('_id').lean();
      if (!taken) return candidate;
      candidateNum += 1n;
    }
  }

  const highestSafe = Number(highestExisting);

  // Ensure the persistent atomic counter is at least as high as any existing APID record
  const currentCounter = await Counter.findById(APPLICANT_COUNTER_ID).select('seq').lean();
  if (!currentCounter || (currentCounter.seq || 0) < highestSafe) {
    await Counter.findOneAndUpdate(
      { _id: APPLICANT_COUNTER_ID },
      { $max: { seq: highestSafe } },
      { upsert: true, returnDocument: 'after' }
    );
  }

  // Atomically increment with no upper limit (retries if a manually inserted record already uses the code)
  while (true) {
    const updated = await Counter.findOneAndUpdate(
      { _id: APPLICANT_COUNTER_ID },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after' }
    ).lean();

    const candidate = formatApplicantId(updated.seq);
    const taken = await Model.findOne({ referenceNumber: candidate }).select('_id').lean();
    if (!taken) return candidate;
  }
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
  formatApplicantId,
};
