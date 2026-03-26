// services/mfaService.js
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';

/**
 * Generate a new MFA Secret and QR Code for a user
 * @param {string} email - User's email (for labeling the QR code)
 */
export const generateMfaSecret = async (email) => {
    const secret = speakeasy.generateSecret({
        name: `ShifaHub (${email})`,
        issuer: 'ShifaHub'
    });

    // Generate QR Code data URL
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    return {
        base32: secret.base32,
        qrCodeUrl
    };
};

/**
 * Verify a TOTP token against a secret
 * @param {string} secret - The user's stored MFA secret (base32)
 * @param {string} token - The 6-digit code entered by the user
 */
export const verifyMfaToken = (secret, token) => {
    return speakeasy.totp.verify({
        secret: secret,
        encoding: 'base32',
        token: token,
        window: 1 // Allow 30 seconds clock drift
    });
};
