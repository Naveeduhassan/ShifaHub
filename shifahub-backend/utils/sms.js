// utils/sms.js
/**
 * SMS is DISABLED per your requirement.
 * All alerts are in-app notifications only.
 */
export const sendSMS = async (phone, message) => {
  console.log(`[SMS DISABLED] Alert for ${phone}: ${message}`);
  return { success: false, reason: 'SMS disabled in ShifaHub' };
};