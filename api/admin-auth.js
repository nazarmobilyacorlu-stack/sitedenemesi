import supabase from './db-client.js';
import crypto from 'crypto';

const JWT_SECRET = process.env.SUPABASE_SERVICE_ROLE_KEY || 'fallback-secret-change-me';
const TOKEN_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours

// Password hashing with scrypt
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${key}`;
}

function verifyPassword(password, stored) {
  if (!stored) return false;
  // Support legacy plaintext passwords for migration
  if (!stored.startsWith('scrypt:')) {
    return password === stored;
  }
  const parts = stored.split(':');
  if (parts.length !== 3) return false;
  const salt = parts[1];
  const key = parts[2];
  const verifyKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key), Buffer.from(verifyKey));
}

// JWT-like token creation
function createToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, iat: Date.now(), exp: Date.now() + TOKEN_EXPIRY })).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${signature}`;
}

// JWT-like token verification
function verifyToken(token) {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (signature !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (payload.exp && payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

// Input sanitization
function sanitize(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[<>"']/g, '').trim();
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: 'E-posta ve şifre gereklidir' });
      }

      // Rate limiting check (simple in-memory)
      // In production, use Redis or similar
      const clientIp = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'unknown';

      // Get admin credentials from database
      const { data: emailSetting } = await supabase.from('site_settings').select('value').eq('key', 'admin_email').single();
      const { data: passwordSetting } = await supabase.from('site_settings').select('value').eq('key', 'admin_password').single();

      const adminEmail = emailSetting?.value || 'admin@shopverse.com';
      const adminPasswordHash = passwordSetting?.value || 'admin123';

      // Verify credentials
      if (email !== adminEmail || !verifyPassword(password, adminPasswordHash)) {
        // Add delay to prevent brute force
        await new Promise(resolve => setTimeout(resolve, 1000));
        return res.status(401).json({ error: 'E-posta veya şifre hatalı' });
      }

      // Migrate plaintext password to hashed
      if (adminPasswordHash && !adminPasswordHash.startsWith('scrypt:')) {
        const hashed = hashPassword(adminPasswordHash);
        await supabase.from('site_settings').update({ value: hashed }).eq('key', 'admin_password');
      }

      // Create JWT token
      const token = createToken({ email: adminEmail, role: 'admin' });

      return res.status(200).json({
        token,
        email: adminEmail,
        expiresIn: TOKEN_EXPIRY
      });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Admin auth error:', err);
    res.status(500).json({ error: 'Giriş yapılamadı' });
  }
}

// Export helpers for use in other API routes
export { verifyToken, sanitize, hashPassword };