const crypto = require('crypto');
const secret = 'ProgrammingSkillDevelopmentPlatformSecretKey123456789';
const email = process.argv[2] || 'saipro695@gmail.com';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const header = b64({ alg: 'HS256', typ: 'JWT' });
const now = Math.floor(Date.now() / 1000);
const payload = b64({ sub: email, iat: now, exp: now + 3600 });
const sig = crypto.createHmac('sha256', secret).update(header + '.' + payload).digest('base64url');
console.log(header + '.' + payload + '.' + sig);
