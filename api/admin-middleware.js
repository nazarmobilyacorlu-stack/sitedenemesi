import crypto from 'crypto';

const JWT_SECRET = process.env.SUPABASE_SERVICE_ROLE_KEY || 'fallback-secret-change-me';

// Verify admin JWT token
export function verifyAdminToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.replace('Bearer ', '');
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64url');
    if (signature !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());
    if (payload.exp && payload.exp < Date.now()) return null;
    if (payload.role !== 'admin') return null;
    return payload;
  } catch {
    return null;
  }
}

// Input sanitization - prevent XSS
export function sanitizeInput(input) {
  if (typeof input === 'string') {
    return input.replace(/[<>]/g, '').trim();
  }
  if (Array.isArray(input)) {
    return input.map(item => sanitizeInput(item));
  }
  if (typeof input === 'object' && input !== null) {
    const sanitized = {};
    for (const [key, value] of Object.entries(input)) {
      sanitized[sanitizeInput(key)] = sanitizeInput(value);
    }
    return sanitized;
  }
  return input;
}

// Sensitive settings keys that should NEVER be returned to frontend
const SENSITIVE_KEYS = new Set([
  'admin_password',
  'iyzico_api_key',
  'iyzico_secret_key',
  'paytr_merchant_key',
  'paytr_merchant_salt',
  'stripe_secret_key',
]);

// Keys that should be masked when returned to admin frontend
const MASK_KEYS = new Set([
  'iyzico_api_key',
  'iyzico_secret_key',
  'paytr_merchant_key',
  'paytr_merchant_salt',
  'stripe_secret_key',
  'stripe_publishable_key',
]);

export function isSensitiveKey(key) {
  return SENSITIVE_KEYS.has(key);
}

export function maskSensitiveValue(key, value) {
  if (!value || value.startsWith('scrypt:')) return value;
  if (MASK_KEYS.has(key)) {
    if (value.length <= 8) return '••••••••';
    return value.substring(0, 4) + '••••' + value.substring(value.length - 4);
  }
  return value;
}