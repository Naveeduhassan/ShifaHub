// scripts/seedPolicies.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Policy from '../models/Policy.js';

dotenv.config();

const policies = [
    {
        type: 'terms',
        title: 'Terms of Service',
        content: `
            <div class="space-y-8 text-slate-600 leading-relaxed">
                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">1. Acceptance of Terms</h3>
                    <p>By accessing or using ShifaHub ("the Platform"), you ("Store Owner," "User") agree to be bound by these Terms. If you do not agree, do not register. ShifaHub is a management tool for retail pharmacies and does not dispense medical advice or medicines directly.</p>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">2. Account Registration & Security</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Verification:</strong> Account creation requires email verification via a 6-digit OTP. You are responsible for maintaining the confidentiality of your credentials.</li>
                        <li><strong>Multi-Tenancy:</strong> Each Store is a distinct logical tenant. You are prohibited from attempting to access data belonging to other Stores (storeId isolation).</li>
                        <li><strong>Staff Management:</strong> As an Owner, you are liable for all actions taken by staff accounts you create under your Store.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">3. Subscription & Billing Lifecycle</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Trial Period:</strong> New Stores receive a 30-day Trial with full access.</li>
                        <li><strong>Payment Verification:</strong> Subscription renewal requires manual payment verification (EasyPaisa/JazzCash/Bank Transfer). You must submit valid proof of payment. Fraudulent proof constitutes immediate termination.</li>
                        <li><strong>Grace Period:</strong> Upon expiry, a 7-day Grace Period is granted. Access remains active, but warnings will be displayed.</li>
                        <li><strong>Blocking:</strong> Failure to renew after the Grace Period results in a blocked state. Access is locked until renewal or Admin intervention.</li>
                        <li><strong>Price Changes:</strong> ShifaHub reserves the right to adjust subscription pricing with 30 days' notice.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">4. Acceptable Use & Medical Compliance</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Legal Compliance & DRAP:</strong> You warrant that your pharmacy holds all necessary local licenses to operate. ShifaHub is strictly a SaaS platform and is not a substitute for Drug Regulatory Authority of Pakistan (DRAP) compliance.</li>
                        <li><strong>Prohibited Items:</strong> You agree not to log controlled substances or illegal items in the Inventory Module that violate local laws.</li>
                        <li><strong>Data Accuracy Responsibility:</strong> ShifaHub does not verify dosage, drug interactions, prescription validity, or government compliance. You are absolutely responsible for the accuracy of inventory batches, expiry dates, and customer ledger entries. If inaccurate information (e.g., incorrect expiry date) causes financial or medical loss during dispensation, ShifaHub bears strictly zero liability.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">5. Intellectual Property</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Global Catalog:</strong> The 15,000+ Global Medicine Database and Company Catalog are proprietary to ShifaHub. You may use them for your store operations but may not scrape, copy, or resell this data.</li>
                        <li><strong>Store Data:</strong> You retain ownership of your Sales, Customer, and Inventory data.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">6. Limitation of Liability</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>No Medical Advice:</strong> ShifaHub does not provide medical advice. Dosage and drug interaction checks are not guaranteed.</li>
                        <li><strong>Financial Loss:</strong> ShifaHub is not liable for financial losses resulting from inventory expiry, theft, pricing errors, or "Khata" leakage.</li>
                        <li><strong>Service Interruption:</strong> Liability is limited to the amount paid for the subscription in the last 3 months.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">7. Cybersecurity Shared Responsibility</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Platform Responsibility:</strong> ShifaHub secures the core infrastructure, administrative authentication architecture, and databases encryption.</li>
                        <li><strong>Store Responsibility:</strong> You are strictly responsible for securing store passwords, staff access, endpoint devices, and protecting local PCs from malware.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">8. Force Majeure</h3>
                    <p>ShifaHub shall not be liable for any failure or delay in performance resulting directly or indirectly from causes beyond our reasonable control, including but not limited to internet shutdowns, government telecommunication restrictions, natural disasters, and catastrophic cloud provider (AWS/MongoDB) outages.</p>
                </section>
            </div>
        `
    },
    {
        type: 'privacy',
        title: 'Privacy Policy',
        content: `
            <div class="space-y-8 text-slate-600 leading-relaxed">
                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">1. Information We Collect</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Account Data:</strong> Name, Email, Phone Number, Store License Number.</li>
                        <li><strong>Business Data:</strong> Inventory lists, Sales Transactions, Purchase Orders, Expense Records.</li>
                        <li><strong>Customer Data:</strong> Names, Phone Numbers, Credit Balances (Khata) of your pharmacy's customers.</li>
                        <li><strong>Technical Data:</strong> IP Address, User Agent, Device Info (collected via Audit Logs for security).</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">2. How We Use Your Data</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Service Delivery:</strong> To provide POS, Inventory, and Ledger functionality.</li>
                        <li><strong>Security:</strong> To monitor for brute-force attacks (Rate Limiter) and unauthorized access (Audit Logs).</li>
                        <li><strong>Communication:</strong> To send OTPs, Subscription Alerts, Expiry Warnings, and System Notifications (Email/In-App).</li>
                        <li><strong>Improvement:</strong> Aggregated, anonymized data may be used to improve the Global Medicine Database.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">3. Data Security & Architecture</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Encryption:</strong> Passwords are hashed using bcryptjs (10 salt rounds). Data in transit is secured via HTTPS/TLS.</li>
                        <li><strong>Database:</strong> Data is stored in MongoDB Atlas (Replica Set) with logical multi-tenancy (storeId isolation).</li>
                        <li><strong>Backups:</strong> Automated daily/weekly backups are performed using zlib compression and SHA-256 integrity hashing.</li>
                        <li><strong>Security Headers:</strong> We employ Helmet.js (CSP, X-Frame-Options) to prevent common web attacks.</li>
                        <li><strong>Breach Notification:</strong> In the event of a confirmed data breach impacting PII, ShifaHub will notify affected Store Owners within 72 hours (GDPR Standard).</li>
                        <li><strong>Cross-Border Transfer:</strong> ShifaHub leverages global cloud infrastructure (e.g., MongoDB Atlas, Vercel). By utilizing the service, you acknowledge that store data may be stored outside of Pakistan.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">4. Customer Ledger (Khata) Privacy</h3>
                    <p>Customer ledger records containing names, phone numbers, and financial balances are isolated logically. We employ encryption at rest, and Platform System Admins cannot view store customer data directly unless authorized during an explicitly logged emergency technical recovery.</p>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">5. Data Sharing & Disclosure</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>No Sale of Data:</strong> We do not sell your store data to third parties.</li>
                        <li><strong>Legal Requirement:</strong> We may disclose data if required by law or binding directive from the PTA to protect the safety of the Platform.</li>
                        <li><strong>Service Providers:</strong> Data may be processed by trusted providers under strict confidentiality agreements.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">6. Your Rights & Data Retention</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Access:</strong> You can export your data via CSV/PDF reports at any time.</li>
                        <li><strong>Deletion:</strong> You may request store deletion, triggering a Soft Delete prior to permanent eradication.</li>
                        <li><strong>Retention Policy:</strong> As a guideline to comply with PTA handling expectations, standard ledger data is retained for 5 years. Active backups are retained for 30 days. Immutable system audit logs are retained for 12 months.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">7. Cookies & Tracking</h3>
                    <p>We use essential cookies for JWT Authentication and session management. No third-party advertising cookies are used.</p>
                </section>
            </div>
        `
    },
    {
        type: 'refund',
        title: 'Refund Policy',
        content: `
            <div class="space-y-8 text-slate-600 leading-relaxed">
                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">1. Scope</h3>
                    <p>This policy applies to ShifaHub Subscription Fees paid by Store Owners. It does not govern refunds you (the Pharmacy) issue to your customers via the POS Return Module.</p>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">2. Subscription Refunds</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Trial Period:</strong> The 30-day Trial is free. No refunds applicable.</li>
                        <li><strong>Manual Payments:</strong> Once a manual payment is approved and the subscription is activated, the fee is non-refundable.</li>
                        <li><strong>Service Failure:</strong> If ShifaHub experiences critical downtime exceeding 48 consecutive hours due to server failure, you may request a service credit.</li>
                        <li><strong>Duplicate Payment:</strong> Verified duplicates will be refunded or credited.</li>
                        <li><strong>Termination Violation:</strong> If an account is suspended or terminated due to a violation of the Terms of Service, no refund will be issued.</li>
                        <li><strong>Taxes:</strong> All SaaS subscription fees are exclusive of local taxes unless explicitly stated otherwise.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">3. Add-Ons & Custom Features</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Custom Development:</strong> Fees for custom features (hasCustomDev) are non-refundable once development work has commenced.</li>
                        <li><strong>Hardware Integration:</strong> Fees for scanner support add-ons are non-refundable once the license key is issued.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">4. How to Request a Refund</h3>
                    <p>Submit a request via the Contact Support module or email finance@shifahub.com with:</p>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li>Store ID</li>
                        <li>Payment Transaction ID</li>
                        <li>Reason for request</li>
                    </ul>
                    <p class="mt-4">Refunds are processed within 14 business days via the original payment method.</p>
                </section>
            </div>
        `
    },
    {
        type: 'sla',
        title: 'Service Level Agreement (SLA)',
        content: `
            <div class="space-y-8 text-slate-600 leading-relaxed">
                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">1. Service Availability</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Uptime Goal:</strong> ShifaHub targets 99.5% uptime during business hours (6 AM – 12 AM PKT).</li>
                        <li><strong>Exclusions:</strong> Downtime caused by Force Majeure, Internet provider issues, or Scheduled Maintenance is not counted against uptime.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">2. Scheduled Maintenance</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Window:</strong> Maintenance is typically scheduled between 3 AM – 5 AM PKT (low traffic).</li>
                        <li><strong>Notification:</strong> Global Announcements will be posted 24 hours in advance for planned maintenance.</li>
                        <li><strong>Maintenance Mode:</strong> During maintenance, the Platform may enter Maintenance Mode. Super Admins retain bypass access; Stores will see a maintenance banner.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">3. Support Response Times</h3>
                    <div class="overflow-x-auto mt-4 ring-1 ring-slate-200 rounded-xl">
                        <table class="w-full text-left bg-white">
                            <thead class="bg-slate-50 border-b border-slate-200">
                                <tr>
                                    <th class="px-6 py-4 text-sm font-bold text-slate-900">Severity</th>
                                    <th class="px-6 py-4 text-sm font-bold text-slate-900">Definition</th>
                                    <th class="px-6 py-4 text-sm font-bold text-slate-900">Target Response</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-200">
                                <tr>
                                    <td class="px-6 py-4 text-sm text-slate-600 font-medium text-rose-600">Critical</td>
                                    <td class="px-6 py-4 text-sm text-slate-600">Platform down, Data Loss, Payment Failure</td>
                                    <td class="px-6 py-4 text-sm text-slate-600 font-medium">< 2 Hours</td>
                                </tr>
                                <tr>
                                    <td class="px-6 py-4 text-sm text-slate-600 font-medium text-amber-600">High</td>
                                    <td class="px-6 py-4 text-sm text-slate-600">Feature Broken (POS, Inventory)</td>
                                    <td class="px-6 py-4 text-sm text-slate-600 font-medium">< 24 Hours</td>
                                </tr>
                                <tr>
                                    <td class="px-6 py-4 text-sm text-slate-600 font-medium text-indigo-600">Normal</td>
                                    <td class="px-6 py-4 text-sm text-slate-600">General Inquiry, How-to Questions</td>
                                    <td class="px-6 py-4 text-sm text-slate-600 font-medium">< 48 Hours</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <p class="mt-6">Support is available via the Contact Message module and Email.</p>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">4. Data Backup & Recovery</h3>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>Frequency:</strong> Automated backups occur daily at 3 AM PKT. Backups are retained for 30 days.</li>
                        <li><strong>Recovery Time Objective (RTO):</strong> ShifaHub models an RTO of 6 hours to restore operational capacity in the event of a catastrophic system failure.</li>
                        <li><strong>Recovery Point Objective (RPO):</strong> ShifaHub maintains an RPO of 24 hours (maximum acceptable data loss window) via daily snapshots.</li>
                        <li><strong>Liability:</strong> In case of data corruption, ShifaHub will restore the most recent valid backup. We are not liable for data loss occurring between the last backup and the incident.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">5. Security Incidents</h3>
                    <p>In the event of a data breach, ShifaHub will:</p>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li>Contain the breach immediately.</li>
                        <li>Notify affected Store Owners via Email and Global Announcement within 72 hours.</li>
                        <li>Provide a report on remediation steps taken.</li>
                    </ul>
                </section>

                <section>
                    <h3 class="text-xl font-bold text-slate-900 mb-4">6. Compensation (Service Credits)</h3>
                    <p>If uptime falls below 99.5% in a calendar month (excluding exclusions):</p>
                    <ul class="list-disc pl-6 space-y-2 mt-4 text-slate-600">
                        <li><strong>99.0% – 99.4%:</strong> 10% credit on next month's subscription.</li>
                        <li><strong>Below 99.0%:</strong> 25% credit on next month's subscription.</li>
                    </ul>
                </section>
            </div>
        `
    }
];

const seedDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        for (const policy of policies) {
            await Policy.findOneAndUpdate(
                { type: policy.type },
                policy,
                { upsert: true, new: true }
            );
            console.log(`Seeded policy: ${policy.type}`);
        }

        console.log('All policies (V4.0) seeded successfully!');
        process.exit();
    } catch (err) {
        console.error('Seeding error:', err);
        process.exit(1);
    }
};

seedDB();
