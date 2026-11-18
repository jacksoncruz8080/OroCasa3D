import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { DbUserRow } from './db.ts';

const SESSION_COOKIE_NAME = 'oro_session';

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) return envSecret;
  // Deterministic fallback derived from process env or local key for seamless dev/preview startup
  const seed = process.env.GOOGLE_CLIENT_SECRET || process.env.APP_URL || 'oro_casa_default_signing_seed_2026';
  return crypto.createHash('sha256').update(seed).digest('hex');
}

interface SessionPayload {
  uid: string;
  exp: number;
}

interface OnboardingPayload {
  email: string;
  name: string;
  photoUrl?: string;
  exp: number;
}

function signPayload(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedToken<T>(token: string): T | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T & { exp?: number };
    if (parsed.exp && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createSessionToken(userId: string): string {
  const payload: SessionPayload = {
    uid: userId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  };
  return signPayload(payload);
}

export function createOnboardingToken(profile: { email: string; name: string; photoUrl?: string }): string {
  const payload: OnboardingPayload = {
    email: profile.email,
    name: profile.name,
    photoUrl: profile.photoUrl,
    exp: Date.now() + 30 * 60 * 1000, // 30 mins
  };
  return signPayload(payload);
}

export function verifyOnboardingToken(token: string): OnboardingPayload | null {
  return verifySignedToken<OnboardingPayload>(token);
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      map[key] = decodeURIComponent(val);
    }
  }
  return map;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const proto = req.headers['x-forwarded-proto'];
  const isHttps = req.secure || proto === 'https' || process.env.NODE_ENV === 'production';
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  const proto = req.headers['x-forwarded-proto'];
  const isHttps = req.secure || proto === 'https' || process.env.NODE_ENV === 'production';
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
  });
}

export interface AuthenticatedRequest extends Request {
  authUser?: DbUserRow;
}

export function createAuthMiddleware(getDatabase: () => DatabaseSync) {
  return function attachAuthUser(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    try {
      const authHeader = req.headers.authorization;
      let token: string | undefined;

      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.slice(7).trim();
      } else {
        const cookies = parseCookies(req.headers.cookie);
        token = cookies[SESSION_COOKIE_NAME];
      }

      if (token) {
        const payload = verifySignedToken<SessionPayload>(token);
        if (payload?.uid) {
          const db = getDatabase();
          const user = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.uid) as DbUserRow | undefined;
          if (user && user.status === 'active') {
            req.authUser = user;
          }
        }
      }
    } catch {
      // ignore invalid session
    }
    next();
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({
      success: false,
      error: 'Autenticação necessária para executar esta operação.',
    });
    return;
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({
      success: false,
      error: 'Autenticação necessária.',
    });
    return;
  }
  if (req.authUser.role !== 'admin') {
    res.status(403).json({
      success: false,
      error: 'Acesso negado: apenas administradores da Oro Casa podem gerenciar o catálogo oficial.',
    });
    return;
  }
  next();
}

export function getGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || '';
  const configured = Boolean(
    clientId &&
    clientSecret &&
    clientId !== 'MY_GOOGLE_CLIENT_ID' &&
    clientSecret !== 'MY_GOOGLE_CLIENT_SECRET'
  );
  return { clientId, clientSecret, configured };
}

export function resolveGoogleRedirectUri(req: Request, requestedOrigin?: string): string {
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl && appUrl !== 'MY_APP_URL' && appUrl.startsWith('http')) {
    return `${appUrl.replace(/\/+$/, '')}/auth/callback`;
  }
  if (requestedOrigin && requestedOrigin.startsWith('http')) {
    return `${requestedOrigin.replace(/\/+$/, '')}/auth/callback`;
  }
  const protoHeader = typeof req.headers['x-forwarded-proto'] === 'string' ? req.headers['x-forwarded-proto'] : req.protocol;
  const host = req.get('host') || 'localhost:3000';
  return `${protoHeader || 'http'}://${host}/auth/callback`;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashResetSecret(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function generateResetCode(): string {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

export function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const configured = Boolean(apiKey && apiKey !== 'MY_RESEND_API_KEY');
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || 'ORO CASA <naoresponda@jssoftware.com.br>';
  return { apiKey, fromEmail, configured };
}

