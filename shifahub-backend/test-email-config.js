// test-email-config.js
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const emailUser = process.env.EMAIL_USER?.trim();
const emailPass = process.env.EMAIL_PASSWORD?.trim();

async function testConfig(name, config) {
    console.log(`\n--- Testing Config: ${name} ---`);
    console.log(`Host: ${config.host}, Port: ${config.port}, Secure: ${config.secure}`);
    const transporter = nodemailer.createTransport(config);

    try {
        await transporter.verify();
        console.log(`✅ ${name}: Connection successful!`);

        // Try sending a real test email
        const info = await transporter.sendMail({
            from: `"${process.env.EMAIL_FROM_NAME || 'ShifaHub Test'}" <${emailUser}>`,
            to: emailUser, // Send to yourself
            subject: `ShifaHub SMTP Test: ${name}`,
            text: `SMTP test successful using ${name} configuration.`
        });
        console.log(`📧 ${name}: Email sent! Message ID: ${info.messageId}`);
        return true;
    } catch (error) {
        console.error(`❌ ${name}: Failed! Error: ${error.message}`);
        return false;
    }
}

async function runTests() {
    if (!emailUser || !emailPass) {
        console.error('❌ Missing EMAIL_USER or EMAIL_PASSWORD in .env');
        process.exit(1);
    }

    console.log(`Testing for user: ${emailUser}`);

    // Configuration 1: Current (.env based)
    const config1 = {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '465', 10),
        secure: process.env.EMAIL_SECURE === 'true' || parseInt(process.env.EMAIL_PORT) === 465,
        auth: { user: emailUser, pass: emailPass }
    };
    await testConfig('Current (.env settings)', config1);

    // Configuration 2: Gmail Recommended (587 / STARTTLS)
    const config2 = {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false, // TLS
        auth: { user: emailUser, pass: emailPass }
    };
    await testConfig('Gmail Recommended (587/STARTTLS)', config2);

    // Configuration 3: Gmail SSL (465)
    const config3 = {
        host: 'smtp.gmail.com',
        port: 465,
        secure: true, // SSL
        auth: { user: emailUser, pass: emailPass }
    };
    // Configuration 4: Nodemailer 'gmail' service
    const config4 = {
        service: 'gmail',
        auth: { user: emailUser, pass: emailPass }
    };
    await testConfig('Nodemailer Service (gmail)', config4);
}

runTests();
