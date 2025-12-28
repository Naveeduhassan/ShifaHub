// services/jazzcashService.js
import crypto from 'crypto';
import axios from 'axios';

const JAZZCASH_CONFIG = {
  MERCHANT_ID: process.env.JAZZCASH_MERCHANT_ID || 'MC12345',
  PASSWORD: process.env.JAZZCASH_PASSWORD || 'password123',
  INTEGRITY_SALT: process.env.JAZZCASH_INTEGRITY_SALT || 'salt123',
  RETURN_URL: process.env.JAZZCASH_RETURN_URL || 'http://localhost:3000/payment/success',
  // 🔥 Remove trailing spaces!
  POST_URL: (process.env.JAZZCASH_POST_URL || 'https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/').trim(),
  CURRENCY: 'PKR',
  VERSION: '2.0' // Use latest
};

const generateSecureHash = (data) => {
  // Sort keys alphabetically
  const sortedKeys = Object.keys(data).sort();
  let hashString = JAZZCASH_CONFIG.INTEGRITY_SALT;

  sortedKeys.forEach(key => {
    const value = data[key];
    if (value !== '' && value != null) {
      hashString += `&${value}`;
    }
  });

  return crypto
    .createHmac('sha256', JAZZCASH_CONFIG.INTEGRITY_SALT)
    .update(hashString)
    .digest('hex')
    .toUpperCase();
};

export const initiateJazzCashPayment = (paymentData) => {
  const { amount, orderId, description = 'ShifaHub Payment' } = paymentData;

  const transactionData = {
    pp_Version: JAZZCASH_CONFIG.VERSION,
    pp_TxnType: 'MWALLET',
    pp_Language: 'EN',
    pp_MerchantID: JAZZCASH_CONFIG.MERCHANT_ID,
    pp_Password: JAZZCASH_CONFIG.PASSWORD,
    pp_TxnRefNo: orderId,
    pp_Amount: Math.round(amount * 100).toString(), // Convert to paisa
    pp_TxnCurrency: JAZZCASH_CONFIG.CURRENCY,
    pp_TxnDateTime: new Date().toISOString().replace(/[-:T]/g, '').substring(0, 14),
    pp_BillReference: orderId,
    pp_Description: description,
    pp_TxnExpiryDateTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().replace(/[-:T]/g, '').substring(0, 14),
    pp_ReturnURL: JAZZCASH_CONFIG.RETURN_URL,
    ppmpf_1: paymentData.customerEmail || '',
    ppmpf_2: paymentData.customerMobile || '',
    ppmpf_3: '',
    ppmpf_4: '',
    ppmpf_5: ''
  };

  transactionData.pp_SecureHash = generateSecureHash(transactionData);
  return {
    postUrl: JAZZCASH_CONFIG.POST_URL,
    transactionData
  };
};

export const verifyJazzCashPayment = (responseData) => {
  const receivedHash = responseData.pp_SecureHash;
  const dataForHash = { ...responseData };
  delete dataForHash.pp_SecureHash;

  const calculatedHash = generateSecureHash(dataForHash);

  if (receivedHash === calculatedHash) {
    return {
      isValid: true,
      status: responseData.pp_ResponseCode === '000' ? 'success' : 'failed',
      transactionId: responseData.pp_TxnRefNo,
      responseCode: responseData.pp_ResponseCode,
      responseMessage: responseData.pp_ResponseMessage
    };
  }

  return {
    isValid: false,
    status: 'invalid',
    message: 'Hash mismatch'
  };
};