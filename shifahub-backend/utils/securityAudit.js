// utils/securityAudit.js
/**
 * Local Security Audit Utility
 * This script tests the custom security middleware against common attack payloads.
 * Run this to verify that NoSQLi/XSS protections are working as expected.
 */

import { mongoSanitizeCustom, xssCleanCustom } from '../middleware/security.js';

const testPayloads = [
    {
        name: 'NoSQL Injection (Basic)',
        data: { username: { '$ne': null }, password: '123' },
        check: (res) => !res.username['$ne'],
        type: 'mongo'
    },
    {
        name: 'NoSQL Injection (Nested)',
        data: { filter: { id: { '$gt': '' } } },
        check: (res) => !res.filter.id['$gt'],
        type: 'mongo'
    },
    {
        name: 'NoSQL Injection (Array)',
        data: { items: [{ '$where': '1' }] },
        check: (res) => !res.items[0]['$where'],
        type: 'mongo'
    },
    {
        name: 'XSS (Basic Tag)',
        data: { comment: '<script>alert(1)</script>Hello' },
        check: (res) => !res.comment.includes('<script>') && res.comment.includes('Hello'),
        type: 'xss'
    },
    {
        name: 'XSS (Event Handler)',
        data: { bio: '<img src=x onerror=alert(1)>' },
        check: (res) => !res.bio.includes('onerror'),
        type: 'xss'
    },
    {
        name: 'XSS (Javascript Link)',
        data: { link: 'javascript:alert(1)' },
        check: (res) => !res.link.includes('javascript:'),
        type: 'xss'
    }
];

export const runSecurityAudit = () => {
    console.log('\n🛡️  Starting ShifaHub Security Audit...\n');
    let passed = 0;
    let failed = 0;

    testPayloads.forEach(test => {
        // Clone data to avoid reference issues
        const req = { body: JSON.parse(JSON.stringify(test.data)) };
        const res = {};
        const next = () => { };

        if (test.type === 'mongo') {
            mongoSanitizeCustom(req, res, next);
        } else {
            xssCleanCustom(req, res, next);
        }

        if (test.check(req.body)) {
            console.log(`✅ [PASS] ${test.name}`);
            passed++;
        } else {
            console.log(`❌ [FAIL] ${test.name}`);
            console.log(`   Result: ${JSON.stringify(req.body)}`);
            failed++;
        }
    });

    console.log(`\nAudit Complete: ${passed} passed, ${failed} failed.\n`);
    return { passed, failed };
};

// If run directly
if (process.argv[1].endsWith('securityAudit.js')) {
    runSecurityAudit();
}
