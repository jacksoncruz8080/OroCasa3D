import express from 'express';
import type { Response } from 'express';
import crypto from 'crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  serializeProductRow,
  serializeUserRow,
  type DbLibraryRow,
  type DbProductRow,
  type DbUserRow,
  type DbProfessionalType,
  type DbLibraryVisibility,
} from './db.ts';
import {
  clearSessionCookie,
  createOnboardingToken,
  createSessionToken,
  generateResetCode,
  getGoogleOAuthConfig,
  getResendConfig,
  hashPassword,
  hashResetSecret,
  requireAdmin,
  requireAuth,
  resolveGoogleRedirectUri,
  setSessionCookie,
  verifyOnboardingToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';

function normalizeProductIds(db: DatabaseSync, libraryId: string): void {
  const rows = db
    .prepare('SELECT id FROM library_products WHERE library_id = ? ORDER BY position ASC, added_at ASC')
    .all(libraryId) as Array<{ id: string }>;
  const updateStmt = db.prepare('UPDATE library_products SET position = ? WHERE id = ?');
  rows.forEach((row, idx) => {
    updateStmt.run(idx, row.id);
  });
}

function hydrateLibrary(
  db: DatabaseSync,
  lib: DbLibraryRow,
  includePrice: boolean,
  includeItems: boolean
) {
  const owner = db
    .prepare('SELECT id, name, photo_url, professional_type, company FROM users WHERE id = ?')
    .get(lib.user_id) as
    | {
        id: string;
        name: string;
        photo_url: string | null;
        professional_type: DbProfessionalType;
        company: string | null;
      }
    | undefined;

  const countRow = db
    .prepare('SELECT COUNT(*) as count FROM library_products WHERE library_id = ?')
    .get(lib.id) as { count: number };

  const previewRows = db
    .prepare(
      `SELECT p.images_json
       FROM library_products lp
       JOIN products p ON p.id = lp.product_id
       WHERE lp.library_id = ?
       ORDER BY lp.position ASC
       LIMIT 4`
    )
    .all(lib.id) as Array<{ images_json: string }>;

  const previewImages: string[] = [];
  for (const pr of previewRows) {
    try {
      const imgs = JSON.parse(pr.images_json) as string[];
      if (imgs[0]) previewImages.push(imgs[0]);
    } catch {
      // skip invalid json
    }
  }

  let items: Array<{
    id: string;
    libraryId: string;
    productId: string;
    position: number;
    addedAt: string;
    product: ReturnType<typeof serializeProductRow>;
  }> | undefined;

  if (includeItems) {
    const itemRows = db
      .prepare(
        `SELECT lp.id as lp_id, lp.library_id, lp.product_id, lp.position, lp.added_at, p.*
         FROM library_products lp
         JOIN products p ON p.id = lp.product_id
         WHERE lp.library_id = ?
         ORDER BY lp.position ASC, lp.added_at ASC`
      )
      .all(lib.id) as unknown as Array<
      DbProductRow & {
        lp_id: string;
        library_id: string;
        product_id: string;
        position: number;
        added_at: string;
      }
    >;

    items = itemRows.map((row) => ({
      id: row.lp_id,
      libraryId: row.library_id,
      productId: row.product_id,
      position: row.position,
      addedAt: row.added_at,
      product: serializeProductRow(row, includePrice),
    }));
  }

  return {
    id: lib.id,
    userId: lib.user_id,
    name: lib.name,
    description: lib.description,
    coverImage: lib.cover_image,
    visibility: lib.visibility,
    createdAt: lib.created_at,
    updatedAt: lib.updated_at,
    productCount: countRow.count,
    previewImages,
    owner: owner
      ? {
          id: owner.id,
          name: owner.name,
          photoUrl: owner.photo_url || undefined,
          professionalType: owner.professional_type,
          company: owner.company || undefined,
        }
      : undefined,
    items,
  };
}

export function registerApiRoutes(app: express.Express, getDatabase: () => DatabaseSync): void {
  const jsonParser = express.json({ limit: '5mb' });

  // ==========================
  // AUTH & GOOGLE OAUTH ROUTES
  // ==========================

  app.get('/api/auth/me', (req: AuthenticatedRequest, res: Response) => {
    res.json({
      user: req.authUser ? serializeUserRow(req.authUser) : null,
    });
  });

  app.patch('/api/auth/me', jsonParser, requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const user = req.authUser!;
    const body = (req.body || {}) as {
      name?: string;
      phone?: string;
      professionalType?: string;
      company?: string;
      caurcau?: string;
      city?: string;
      state?: string;
      photoUrl?: string;
    };

    const nextName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : user.name;
    const nextPhone = typeof body.phone === 'string' ? body.phone.trim() : user.phone;
    const nextProfType: DbProfessionalType =
      body.professionalType === 'architect' || body.professionalType === 'seller'
        ? body.professionalType
        : user.professional_type;
    const nextCompany = typeof body.company === 'string' ? body.company.trim() : user.company;
    const nextCau = typeof body.caurcau === 'string' ? body.caurcau.trim() : user.caurcau;
    const nextCity = typeof body.city === 'string' ? body.city.trim() : user.city;
    const nextState = typeof body.state === 'string' ? body.state.trim() : user.state;
    const nextPhoto = typeof body.photoUrl === 'string' ? body.photoUrl.trim() : user.photo_url;

    db.prepare(
      `UPDATE users
       SET name = ?, phone = ?, professional_type = ?, company = ?, caurcau = ?, city = ?, state = ?, photo_url = ?
       WHERE id = ?`
    ).run(
      nextName,
      nextPhone || null,
      nextProfType,
      nextCompany || null,
      nextCau || null,
      nextCity || null,
      nextState || null,
      nextPhoto || null,
      user.id
    );

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as unknown as DbUserRow;
    res.json({ success: true, user: serializeUserRow(updated) });
  });

  app.get('/api/auth/google/status', (req: AuthenticatedRequest, res: Response) => {
    const cfg = getGoogleOAuthConfig();
    const origin = typeof req.query.origin === 'string' ? req.query.origin : undefined;
    res.json({
      configured: cfg.configured,
      callbackUrl: resolveGoogleRedirectUri(req, origin),
    });
  });

  app.get('/api/auth/google/url', (req: AuthenticatedRequest, res: Response) => {
    const cfg = getGoogleOAuthConfig();
    const origin = typeof req.query.origin === 'string' ? req.query.origin : undefined;
    const redirectUri = resolveGoogleRedirectUri(req, origin);

    if (!cfg.configured) {
      res.json({
        configured: false,
        callbackUrl: redirectUri,
        message: 'Credenciais Google OAuth (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) ainda não configuradas.',
      });
      return;
    }

    const statePayload = Buffer.from(JSON.stringify({ redirectUri, nonce: crypto.randomUUID() }), 'utf8').toString('base64url');
    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'online',
      prompt: 'select_account',
      state: statePayload,
    });

    res.json({
      configured: true,
      callbackUrl: redirectUri,
      url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    });
  });

  const handleGoogleCallback = async (req: AuthenticatedRequest, res: Response) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const stateRaw = typeof req.query.state === 'string' ? req.query.state : '';
    const oauthError = typeof req.query.error === 'string' ? req.query.error : '';

    if (oauthError || !code) {
      res.send(`
        <html><body style="font-family:sans-serif;padding:24px;background:#F7F6F2;color:#242424;">
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'ORO_GOOGLE_AUTH_ERROR', error: ${JSON.stringify(oauthError || 'Autenticação cancelada.')} }, '*');
              window.close();
            }
          </script>
          <p>Autenticação cancelada. Você pode fechar esta janela.</p>
        </body></html>
      `);
      return;
    }

    try {
      const cfg = getGoogleOAuthConfig();
      if (!cfg.configured) {
        throw new Error('Google OAuth não configurado no servidor.');
      }

      let redirectUri = resolveGoogleRedirectUri(req);
      if (stateRaw) {
        try {
          const decodedState = JSON.parse(Buffer.from(stateRaw, 'base64url').toString('utf8')) as { redirectUri?: string };
          if (decodedState.redirectUri && decodedState.redirectUri.startsWith('http')) {
            redirectUri = decodedState.redirectUri;
          }
        } catch {
          // ignore malformed state
        }
      }

      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }).toString(),
      });

      const tokenData = (await tokenResponse.json()) as { access_token?: string; error_description?: string };
      if (!tokenResponse.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description || 'Falha ao obter token do Google.');
      }

      const profileResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const profile = (await profileResponse.json()) as {
        sub?: string;
        name?: string;
        email?: string;
        picture?: string;
      };

      if (!profile.email) {
        throw new Error('E-mail não retornado pela conta Google.');
      }

      const db = getDatabase();
      const existing = db
        .prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)')
        .get(profile.email) as DbUserRow | undefined;

      if (existing) {
        if (existing.status === 'blocked') {
          res.send(`
            <html><body>
              <script>
                if (window.opener) {
                  window.opener.postMessage({ type: 'ORO_GOOGLE_AUTH_ERROR', error: 'Conta bloqueada pela administração ORO CASA.' }, '*');
                  window.close();
                }
              </script>
            </body></html>
          `);
          return;
        }

        // Update missing avatar from Google if available
        if (profile.picture && !existing.photo_url) {
          db.prepare('UPDATE users SET photo_url = ? WHERE id = ?').run(profile.picture, existing.id);
          existing.photo_url = profile.picture;
        }

        const sessionToken = createSessionToken(existing.id);
        setSessionCookie(req, res, sessionToken);
        const serialized = serializeUserRow(existing);

        res.send(`
          <html><body style="font-family:sans-serif;padding:24px;background:#F7F6F2;color:#242424;">
            <script>
              if (window.opener) {
                window.opener.postMessage({
                  type: 'ORO_GOOGLE_AUTH_SUCCESS',
                  needsOnboarding: false,
                  token: ${JSON.stringify(sessionToken)},
                  user: ${JSON.stringify(serialized)}
                }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Login realizado com sucesso. Redirecionando...</p>
          </body></html>
        `);
        return;
      }

      // First access: trigger onboarding flow asking for professional profile (architect or seller) + optional phone
      const onboardingToken = createOnboardingToken({
        email: profile.email,
        name: profile.name || profile.email.split('@')[0],
        photoUrl: profile.picture,
      });

      res.send(`
        <html><body style="font-family:sans-serif;padding:24px;background:#F7F6F2;color:#242424;">
          <script>
            if (window.opener) {
              window.opener.postMessage({
                type: 'ORO_GOOGLE_AUTH_SUCCESS',
                needsOnboarding: true,
                onboardingToken: ${JSON.stringify(onboardingToken)},
                googleProfile: {
                  name: ${JSON.stringify(profile.name || profile.email.split('@')[0])},
                  email: ${JSON.stringify(profile.email)},
                  photoUrl: ${JSON.stringify(profile.picture || '')}
                }
              }, '*');
              window.close();
            } else {
              window.location.href = '/';
            }
          </script>
          <p>Conta Google verificada. Finalize seu cadastro na janela principal...</p>
        </body></html>
      `);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao autenticar com Google.';
      res.send(`
        <html><body style="font-family:sans-serif;padding:24px;background:#F7F6F2;color:#242424;">
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'ORO_GOOGLE_AUTH_ERROR', error: ${JSON.stringify(msg)} }, '*');
              window.close();
            }
          </script>
          <p>${msg}</p>
        </body></html>
      `);
    }
  };

  app.get('/auth/callback', handleGoogleCallback);
  app.get('/auth/callback/', handleGoogleCallback);

  function resolveAppBaseUrl(req: express.Request): string {
    const appUrl = process.env.APP_URL?.trim();
    if (appUrl && appUrl !== 'MY_APP_URL' && appUrl.startsWith('http')) {
      return appUrl.replace(/\/+$/, '');
    }
    const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (originHeader.startsWith('http')) {
      return originHeader.replace(/\/+$/, '');
    }
    const protoHeader =
      typeof req.headers['x-forwarded-proto'] === 'string' ? req.headers['x-forwarded-proto'] : req.protocol;
    const host = req.get('host') || 'localhost:3000';
    return `${protoHeader || 'http'}://${host}`;
  }

  function escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async function sendWelcomeEmail(params: {
    to: string;
    name: string;
    professionalType: DbProfessionalType;
    signupMethod: 'google' | 'email';
    baseUrl: string;
  }): Promise<void> {
    const resend = getResendConfig();
    if (!resend.configured) {
      console.warn('[Resend] RESEND_API_KEY não configurada — e-mail de boas-vindas não enviado.');
      return;
    }

    const safeName = escapeHtml(params.name);
    const profileLabel =
      params.professionalType === 'seller' ? 'Vendedor(a) / Consultor(a)' : 'Arquiteto(a)';
    const methodLabel =
      params.signupMethod === 'google' ? 'Conta Google' : 'E-mail e senha';

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F7F6F2; padding: 32px 16px; color: #242424;">
        <div style="max-width: 540px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #D9D1C5; border-radius: 6px; padding: 32px;">
          <div style="text-align: center; border-bottom: 1px solid #EFECE6; padding-bottom: 20px; margin-bottom: 24px;">
            <div style="font-size: 22px; letter-spacing: 0.25em; font-weight: 600; color: #242424;">ORO CASA</div>
            <div style="font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: #8C734B; margin-top: 4px;">Bem-vindo(a) ao Portal</div>
          </div>

          <p style="font-size: 16px; line-height: 1.6; margin: 0 0 14px;">Olá, <strong>${safeName}</strong>!</p>
          <p style="font-size: 14px; line-height: 1.65; color: #5A5752; margin: 0 0 20px;">
            Sua conta <strong>${escapeHtml(profileLabel)}</strong> na <strong>ORO CASA</strong> foi criada com sucesso via ${escapeHtml(methodLabel)}.
          </p>

          <div style="background-color: #F7F6F2; border: 1px solid #D9D1C5; border-radius: 6px; padding: 18px 20px; margin-bottom: 24px;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.14em; color: #8C734B; font-weight: 600; margin-bottom: 10px;">
              O que você já pode fazer no sistema
            </div>
            <ul style="margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.75; color: #242424;">
              <li>Consultar valores e prazos de toda a coleção de mobiliário</li>
              <li>Baixar arquivos <strong>.SKP</strong> e visualizar móveis em <strong>3D 360°</strong></li>
              <li>Criar e compartilhar <strong>Bibliotecas</strong> personalizadas</li>
              <li>Montar projetos por ambiente e gerar <strong>Orçamentos em PDF</strong></li>
            </ul>
          </div>

          <div style="text-align: center; margin-bottom: 24px;">
            <a href="${params.baseUrl}" style="display: inline-block; background-color: #242424; color: #FFFFFF; text-decoration: none; font-size: 13px; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 600; padding: 13px 28px; border-radius: 4px;">
              Acessar ORO CASA
            </a>
          </div>

          <p style="font-size: 12px; line-height: 1.5; color: #77746F; margin: 0; border-top: 1px solid #EFECE6; padding-top: 16px;">
            Este é um e-mail automático enviado por naoresponda@jssoftware.com.br. Caso precise redefinir sua senha no futuro, basta clicar em &ldquo;Esqueceu a senha?&rdquo; na tela de login.
          </p>
        </div>
      </div>
    `;

    const text = [
      `Olá, ${params.name}!`,
      '',
      `Sua conta (${profileLabel}) na ORO CASA foi criada com sucesso via ${methodLabel}.`,
      '',
      'Agora você já pode consultar preços, baixar arquivos .SKP, visualizar móveis em 3D 360°, criar bibliotecas e gerar orçamentos em PDF.',
      '',
      `Acesse o portal em: ${params.baseUrl}`,
    ].join('\n');

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resend.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resend.fromEmail,
          to: [params.to],
          subject: 'Bem-vindo(a) à ORO CASA — Sua conta foi criada',
          html,
          text,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        console.error('[Resend] Falha ao enviar e-mail de boas-vindas:', response.status, errBody);
      }
    } catch (err) {
      console.error('[Resend] Erro de rede ao enviar e-mail de boas-vindas:', err);
    }
  }

  // First access onboarding completion (creates account & authenticates)
  app.post('/api/auth/complete-onboarding', jsonParser, (req: AuthenticatedRequest, res: Response) => {
    try {
      const db = getDatabase();
      const body = (req.body || {}) as {
        onboardingToken?: string;
        name?: string;
        email?: string;
        photoUrl?: string;
        professionalType?: string;
        phone?: string;
        company?: string;
      };

      let email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      let defaultName = typeof body.name === 'string' ? body.name.trim() : '';
      let photoUrl = typeof body.photoUrl === 'string' ? body.photoUrl.trim() : '';

      if (body.onboardingToken) {
        const verified = verifyOnboardingToken(body.onboardingToken);
        if (!verified) {
          res.status(400).json({ success: false, error: 'Sessão de cadastro Google expirada. Tente novamente.' });
          return;
        }
        email = verified.email.toLowerCase();
        if (!defaultName) defaultName = verified.name;
        if (!photoUrl && verified.photoUrl) photoUrl = verified.photoUrl;
      }

      if (!defaultName || !email || !email.includes('@')) {
        res.status(400).json({ success: false, error: 'Nome completo e e-mail válido são obrigatórios.' });
        return;
      }

      if (body.professionalType !== 'architect' && body.professionalType !== 'seller') {
        res.status(400).json({
          success: false,
          error: 'Selecione obrigatoriamente o tipo de perfil profissional: Arquiteto ou Vendedor.',
        });
        return;
      }

      const existing = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(email) as DbUserRow | undefined;
      if (existing) {
        if (existing.status === 'blocked') {
          res.status(403).json({ success: false, error: 'Esta conta está bloqueada pela administração.' });
          return;
        }
        const token = createSessionToken(existing.id);
        setSessionCookie(req, res, token);
        res.json({ success: true, token, user: serializeUserRow(existing) });
        return;
      }

      const userId = `usr-${crypto.randomUUID().slice(0, 10)}`;
      const now = new Date().toISOString();
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const company = typeof body.company === 'string' ? body.company.trim() : '';

      db.prepare(
        `INSERT INTO users (id, name, email, photo_url, phone, professional_type, role, company, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'user', ?, 'active', ?)`
      ).run(
        userId,
        defaultName,
        email,
        photoUrl || null,
        phone || null,
        body.professionalType,
        company || null,
        now
      );

      const created = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as unknown as DbUserRow;
      const token = createSessionToken(created.id);
      setSessionCookie(req, res, token);

      void sendWelcomeEmail({
        to: created.email,
        name: created.name,
        professionalType: created.professional_type,
        signupMethod: body.onboardingToken ? 'google' : 'email',
        baseUrl: resolveAppBaseUrl(req),
      });

      res.status(201).json({
        success: true,
        token,
        user: serializeUserRow(created),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar conta profissional.';
      res.status(500).json({ success: false, error: msg });
    }
  });

  // Email + password registration
  app.post('/api/auth/register', jsonParser, (req: AuthenticatedRequest, res: Response) => {
    try {
      const db = getDatabase();
      const body = (req.body || {}) as {
        name?: string;
        email?: string;
        password?: string;
        professionalType?: string;
        phone?: string;
        company?: string;
      };

      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const company = typeof body.company === 'string' ? body.company.trim() : '';

      if (!name || !email || !email.includes('@')) {
        res.status(400).json({ success: false, error: 'Nome completo e e-mail válido são obrigatórios.' });
        return;
      }

      if (password.length < 6) {
        res.status(400).json({ success: false, error: 'A senha deve ter pelo menos 6 caracteres.' });
        return;
      }

      if (body.professionalType !== 'architect' && body.professionalType !== 'seller') {
        res.status(400).json({
          success: false,
          error: 'Selecione sua área de atuação: Arquiteto ou Vendedor.',
        });
        return;
      }

      const existing = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(email) as DbUserRow | undefined;
      if (existing) {
        if (existing.status === 'blocked') {
          res.status(403).json({ success: false, error: 'Esta conta está bloqueada pela administração.' });
          return;
        }
        if (existing.password_hash) {
          res.status(409).json({
            success: false,
            error: 'Este e-mail já possui uma conta cadastrada. Faça login ou clique em "Esqueceu a senha?".',
          });
          return;
        }
        res.status(409).json({
          success: false,
          error: 'Este e-mail já está vinculado ao login Google. Entre com o Google ou use "Esqueceu a senha?" para criar uma senha.',
        });
        return;
      }

      const userId = `usr-${crypto.randomUUID().slice(0, 10)}`;
      const now = new Date().toISOString();
      const passwordHash = hashPassword(password);

      db.prepare(
        `INSERT INTO users (id, name, email, phone, professional_type, role, company, status, password_hash, created_at)
         VALUES (?, ?, ?, ?, ?, 'user', ?, 'active', ?, ?)`
      ).run(
        userId,
        name,
        email,
        phone || null,
        body.professionalType,
        company || null,
        passwordHash,
        now
      );

      const created = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as unknown as DbUserRow;
      const token = createSessionToken(created.id);
      setSessionCookie(req, res, token);

      void sendWelcomeEmail({
        to: created.email,
        name: created.name,
        professionalType: created.professional_type,
        signupMethod: 'email',
        baseUrl: resolveAppBaseUrl(req),
      });

      res.status(201).json({
        success: true,
        token,
        user: serializeUserRow(created),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar conta.';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/auth/login', jsonParser, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const body = (req.body || {}) as { email?: string; password?: string };
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ success: false, error: 'Informe seu e-mail e sua senha.' });
      return;
    }

    const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(email) as DbUserRow | undefined;
    if (!user) {
      res.status(401).json({ success: false, error: 'E-mail ou senha incorretos.' });
      return;
    }
    if (user.status === 'blocked') {
      res.status(403).json({ success: false, error: 'Acesso bloqueado pela administração ORO CASA.' });
      return;
    }
    if (user.status === 'pending_approval') {
      res.status(403).json({ success: false, error: 'Cadastro aguardando aprovação administrativa.' });
      return;
    }

    if (!user.password_hash) {
      res.status(401).json({
        success: false,
        error: 'Esta conta ainda não possui senha definida. Entre com o Google ou clique em "Esqueceu a senha?" para criar uma senha.',
      });
      return;
    }

    if (!verifyPassword(password, user.password_hash)) {
      res.status(401).json({ success: false, error: 'E-mail ou senha incorretos.' });
      return;
    }

    const token = createSessionToken(user.id);
    setSessionCookie(req, res, token);
    res.json({ success: true, token, user: serializeUserRow(user) });
  });

  app.post('/api/auth/forgot-password', jsonParser, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const db = getDatabase();
      const body = (req.body || {}) as { email?: string };
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

      if (!email || !email.includes('@')) {
        res.status(400).json({ success: false, error: 'Informe um endereço de e-mail válido.' });
        return;
      }

      const resend = getResendConfig();
      if (!resend.configured) {
        res.status(503).json({
          success: false,
          error: 'Envio de e-mail ainda não configurado no servidor (defina RESEND_API_KEY).',
        });
        return;
      }

      const user = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(email) as DbUserRow | undefined;

      if (!user || user.status === 'blocked') {
        res.json({
          success: true,
          message: 'Se o e-mail estiver cadastrado, enviamos um código de 6 dígitos e um link para redefinir sua senha.',
        });
        return;
      }

      const rawToken = crypto.randomBytes(32).toString('base64url');
      const code = generateResetCode();
      const tokenHash = hashResetSecret(rawToken);
      const codeHash = hashResetSecret(`${user.id}:${code}`);
      const now = new Date();
      const nowIso = now.toISOString();
      const expiresIso = new Date(now.getTime() + 30 * 60 * 1000).toISOString();

      // Invalidate any previous unused reset tokens for this user
      db.prepare('UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL').run(
        nowIso,
        user.id
      );

      db.prepare(
        `INSERT INTO password_reset_tokens (id, user_id, token_hash, code_hash, expires_at, used_at, created_at)
         VALUES (?, ?, ?, ?, ?, NULL, ?)`
      ).run(`prt-${crypto.randomUUID().slice(0, 12)}`, user.id, tokenHash, codeHash, expiresIso, nowIso);

      const baseUrl = resolveAppBaseUrl(req);
      const resetLink = `${baseUrl}/?resetToken=${encodeURIComponent(rawToken)}`;
      const safeName = escapeHtml(user.name);

      const emailHtml = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F7F6F2; padding: 32px 16px; color: #242424;">
          <div style="max-width: 520px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #D9D1C5; border-radius: 6px; padding: 32px;">
            <div style="text-align: center; border-bottom: 1px solid #EFECE6; padding-bottom: 20px; margin-bottom: 24px;">
              <div style="font-size: 22px; letter-spacing: 0.25em; font-weight: 600; color: #242424;">ORO CASA</div>
              <div style="font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: #8C734B; margin-top: 4px;">Recuperação de Senha</div>
            </div>

            <p style="font-size: 15px; line-height: 1.6; margin: 0 0 16px;">Olá, <strong>${safeName}</strong>.</p>
            <p style="font-size: 14px; line-height: 1.6; color: #5A5752; margin: 0 0 20px;">
              Recebemos uma solicitação para criar ou redefinir a senha da sua conta na ORO CASA. Use o código abaixo na tela de recuperação ou clique no botão:
            </p>

            <div style="background-color: #F7F6F2; border: 1px solid #D9D1C5; border-radius: 6px; padding: 18px; text-align: center; margin-bottom: 24px;">
              <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.15em; color: #5A5752; margin-bottom: 6px;">Código de Verificação</div>
              <div style="font-size: 30px; font-weight: 700; letter-spacing: 0.3em; color: #242424; font-family: monospace;">${code}</div>
            </div>

            <div style="text-align: center; margin-bottom: 24px;">
              <a href="${resetLink}" style="display: inline-block; background-color: #242424; color: #FFFFFF; text-decoration: none; font-size: 13px; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 600; padding: 13px 26px; border-radius: 4px;">
                Redefinir Minha Senha
              </a>
            </div>

            <p style="font-size: 12px; line-height: 1.5; color: #77746F; margin: 0;">
              Este código e o link são válidos por <strong>30 minutos</strong>. Se você não solicitou a alteração, pode ignorar este e-mail com segurança.
            </p>
          </div>
        </div>
      `;

      const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resend.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resend.fromEmail,
          to: [user.email],
          subject: 'Código para redefinir sua senha — ORO CASA',
          html: emailHtml,
          text: `Olá, ${user.name}.\n\nUse o código ${code} para redefinir sua senha na ORO CASA ou acesse: ${resetLink}\n\nEste código expira em 30 minutos.`,
        }),
      });

      if (!resendResponse.ok) {
        const resendError = (await resendResponse.json().catch(() => ({}))) as { message?: string; error?: string };
        console.error('Erro ao enviar e-mail pelo Resend:', resendError);
        res.status(502).json({
          success: false,
          error: resendError.message || resendError.error || 'Não foi possível enviar o e-mail de recuperação pelo Resend.',
        });
        return;
      }

      res.json({
        success: true,
        message: 'Enviamos um código de 6 dígitos e um link de recuperação para o seu e-mail.',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar recuperação de senha.';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/auth/reset-password', jsonParser, (req: AuthenticatedRequest, res: Response) => {
    try {
      const db = getDatabase();
      const body = (req.body || {}) as {
        token?: string;
        email?: string;
        code?: string;
        newPassword?: string;
      };

      const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const code = typeof body.code === 'string' ? body.code.trim() : '';
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

      if (newPassword.length < 6) {
        res.status(400).json({ success: false, error: 'A nova senha deve ter pelo menos 6 caracteres.' });
        return;
      }

      interface ResetRow {
        id: string;
        user_id: string;
        expires_at: string;
        used_at: string | null;
      }

      let resetRow: ResetRow | undefined;

      if (rawToken) {
        const tokenHash = hashResetSecret(rawToken);
        resetRow = db
          .prepare('SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ? AND used_at IS NULL')
          .get(tokenHash) as ResetRow | undefined;
      } else if (email && code) {
        const targetUser = db.prepare('SELECT id FROM users WHERE LOWER(email) = LOWER(?)').get(email) as { id: string } | undefined;
        if (targetUser) {
          const codeHash = hashResetSecret(`${targetUser.id}:${code}`);
          resetRow = db
            .prepare(
              'SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE user_id = ? AND code_hash = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1'
            )
            .get(targetUser.id, codeHash) as ResetRow | undefined;
        }
      } else {
        res.status(400).json({
          success: false,
          error: 'Informe seu e-mail e o código de 6 dígitos recebido, ou utilize o link do e-mail.',
        });
        return;
      }

      if (!resetRow) {
        res.status(400).json({
          success: false,
          error: 'Código ou link inválido ou já utilizado. Solicite uma nova recuperação.',
        });
        return;
      }

      if (new Date(resetRow.expires_at).getTime() < Date.now()) {
        res.status(400).json({
          success: false,
          error: 'Este código ou link expirou. Solicite uma nova recuperação de senha.',
        });
        return;
      }

      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(resetRow.user_id) as DbUserRow | undefined;
      if (!user || user.status === 'blocked') {
        res.status(403).json({ success: false, error: 'Conta não encontrada ou bloqueada.' });
        return;
      }

      const nowIso = new Date().toISOString();
      const newHash = hashPassword(newPassword);

      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, user.id);
      db.prepare('UPDATE password_reset_tokens SET used_at = ? WHERE user_id = ? AND used_at IS NULL').run(
        nowIso,
        user.id
      );

      if (user.status === 'active') {
        const sessionToken = createSessionToken(user.id);
        setSessionCookie(req, res, sessionToken);
        res.json({
          success: true,
          token: sessionToken,
          user: serializeUserRow(user),
          message: 'Senha redefinida com sucesso!',
        });
        return;
      }

      res.json({
        success: true,
        message: 'Senha redefinida com sucesso!',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao redefinir a senha.';
      res.status(500).json({ success: false, error: msg });
    }
  });

  app.post('/api/auth/demo-switch', jsonParser, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const body = (req.body || {}) as { role?: string };
    const targetRole = body.role;

    if (targetRole === 'guest') {
      clearSessionCookie(req, res);
      res.json({ success: true, token: null, user: null });
      return;
    }

    let user: DbUserRow | undefined;
    if (targetRole === 'admin') {
      user = db.prepare("SELECT * FROM users WHERE role = 'admin' AND status = 'active' LIMIT 1").get() as DbUserRow | undefined;
    } else if (targetRole === 'sales') {
      user = db
        .prepare("SELECT * FROM users WHERE role = 'user' AND professional_type = 'seller' AND status = 'active' LIMIT 1")
        .get() as DbUserRow | undefined;
    } else if (targetRole === 'architect') {
      user = db
        .prepare("SELECT * FROM users WHERE role = 'user' AND professional_type = 'architect' AND status = 'active' LIMIT 1")
        .get() as DbUserRow | undefined;
    }

    if (!user) {
      res.status(404).json({ success: false, error: 'Perfil de demonstração não encontrado.' });
      return;
    }

    const token = createSessionToken(user.id);
    setSessionCookie(req, res, token);
    res.json({ success: true, token, user: serializeUserRow(user) });
  });

  app.post('/api/auth/logout', (req: AuthenticatedRequest, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ success: true });
  });

  // Admin user management
  app.get('/api/users', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all() as unknown as DbUserRow[];
    res.json({ users: rows.map(serializeUserRow) });
  });

  // ==========================
  // OFFICIAL PRODUCTS CATALOG (Admin-exclusive mutations)
  // ==========================

  app.get('/api/products', (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const isAdmin = req.authUser?.role === 'admin';
    const includePrice = Boolean(req.authUser);

    const rows = isAdmin
      ? (db.prepare('SELECT * FROM products ORDER BY featured DESC, created_at DESC').all() as unknown as DbProductRow[])
      : (db.prepare('SELECT * FROM products WHERE published = 1 ORDER BY featured DESC, created_at DESC').all() as unknown as DbProductRow[]);

    res.json({
      products: rows.map((row) => serializeProductRow(row, includePrice)),
    });
  });

  app.post('/api/products', jsonParser, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const p = (req.body || {}) as {
      id?: string;
      code?: string;
      name?: string;
      category?: string;
      manufacturerId?: string;
      designer?: string;
      shortDescription?: string;
      fullDescription?: string;
      dimensions?: object;
      materials?: string[];
      finishes?: string[];
      images?: string[];
      price?: number;
      sketchUpFileName?: string;
      sketchUpFileSize?: string;
      sketchUpUrl?: string;
      model_3d_url?: string;
      model_3d_format?: string;
      model_3d_preview?: string;
      model_3d_status?: string;
      environment?: string;
      style?: string;
      inStock?: boolean;
      leadTimeWeeks?: number;
      featured?: boolean;
      published?: boolean;
    };

    if (!p.name || !p.code) {
      res.status(400).json({ success: false, error: 'Nome e código do produto são obrigatórios.' });
      return;
    }

    const id = p.id || `prod-${Date.now()}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO products (
        id, code, name, category, manufacturer_id, designer, short_description, full_description,
        dimensions_json, materials_json, finishes_json, images_json, price,
        sketchup_file_name, sketchup_file_size, sketchup_url,
        model_3d_url, model_3d_format, model_3d_preview, model_3d_status,
        environment, style, in_stock, lead_time_weeks, featured, published, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      p.code,
      p.name,
      p.category || 'sofas-poltronas',
      p.manufacturerId || 'mfg-bassano',
      p.designer || null,
      p.shortDescription || '',
      p.fullDescription || '',
      JSON.stringify(p.dimensions || { widthCm: 200, heightCm: 75, depthCm: 90 }),
      JSON.stringify(p.materials || []),
      JSON.stringify(p.finishes || []),
      JSON.stringify(p.images || ['/src/assets/images/oro_sofa_verona_1794251819128.jpg']),
      Number(p.price) || 0,
      p.sketchUpFileName || null,
      p.sketchUpFileSize || null,
      p.sketchUpUrl || null,
      p.model_3d_url || null,
      p.model_3d_format || null,
      p.model_3d_preview || null,
      p.model_3d_status || null,
      p.environment || 'living',
      p.style || 'contemporary',
      p.inStock === false ? 0 : 1,
      Number(p.leadTimeWeeks) || 4,
      p.featured ? 1 : 0,
      p.published === false ? 0 : 1,
      now
    );

    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as unknown as DbProductRow;
    res.status(201).json({ success: true, product: serializeProductRow(created, true) });
  });

  app.patch('/api/products/:id', jsonParser, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as DbProductRow | undefined;
    if (!existing) {
      res.status(404).json({ success: false, error: 'Produto não encontrado.' });
      return;
    }

    const u = (req.body || {}) as Record<string, unknown>;
    db.prepare(
      `UPDATE products SET
        code = ?, name = ?, category = ?, manufacturer_id = ?, designer = ?,
        short_description = ?, full_description = ?, dimensions_json = ?,
        materials_json = ?, finishes_json = ?, images_json = ?, price = ?,
        sketchup_file_name = ?, sketchup_file_size = ?, sketchup_url = ?,
        model_3d_url = ?, model_3d_format = ?, model_3d_preview = ?, model_3d_status = ?,
        environment = ?, style = ?, in_stock = ?, lead_time_weeks = ?, featured = ?, published = ?
       WHERE id = ?`
    ).run(
      typeof u.code === 'string' ? u.code : existing.code,
      typeof u.name === 'string' ? u.name : existing.name,
      typeof u.category === 'string' ? u.category : existing.category,
      typeof u.manufacturerId === 'string' ? u.manufacturerId : existing.manufacturer_id,
      typeof u.designer === 'string' ? u.designer : existing.designer,
      typeof u.shortDescription === 'string' ? u.shortDescription : existing.short_description,
      typeof u.fullDescription === 'string' ? u.fullDescription : existing.full_description,
      u.dimensions ? JSON.stringify(u.dimensions) : existing.dimensions_json,
      u.materials ? JSON.stringify(u.materials) : existing.materials_json,
      u.finishes ? JSON.stringify(u.finishes) : existing.finishes_json,
      u.images ? JSON.stringify(u.images) : existing.images_json,
      typeof u.price === 'number' ? u.price : existing.price,
      typeof u.sketchUpFileName === 'string' ? u.sketchUpFileName : existing.sketchup_file_name,
      typeof u.sketchUpFileSize === 'string' ? u.sketchUpFileSize : existing.sketchup_file_size,
      typeof u.sketchUpUrl === 'string' ? u.sketchUpUrl : existing.sketchup_url,
      typeof u.model_3d_url === 'string' ? u.model_3d_url : existing.model_3d_url,
      typeof u.model_3d_format === 'string' ? u.model_3d_format : existing.model_3d_format,
      typeof u.model_3d_preview === 'string' ? u.model_3d_preview : existing.model_3d_preview,
      typeof u.model_3d_status === 'string' ? u.model_3d_status : existing.model_3d_status,
      typeof u.environment === 'string' ? u.environment : existing.environment,
      typeof u.style === 'string' ? u.style : existing.style,
      typeof u.inStock === 'boolean' ? (u.inStock ? 1 : 0) : existing.in_stock,
      typeof u.leadTimeWeeks === 'number' ? u.leadTimeWeeks : existing.lead_time_weeks,
      typeof u.featured === 'boolean' ? (u.featured ? 1 : 0) : existing.featured,
      typeof u.published === 'boolean' ? (u.published ? 1 : 0) : existing.published,
      id
    );

    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as unknown as DbProductRow;
    res.json({ success: true, product: serializeProductRow(updated, true) });
  });

  app.delete('/api/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ success: false, error: 'Produto não encontrado.' });
      return;
    }
    res.json({ success: true });
  });

  app.post('/api/products/bulk-price', jsonParser, requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const body = (req.body || {}) as { percentage?: number; categoryId?: string };
    const percentage = Number(body.percentage) || 0;
    if (percentage === 0) {
      res.json({ success: true, updated: 0 });
      return;
    }
    const factor = 1 + percentage / 100;
    const rows =
      body.categoryId && body.categoryId !== 'all'
        ? (db.prepare('SELECT id, price FROM products WHERE category = ?').all(body.categoryId) as Array<{ id: string; price: number }>)
        : (db.prepare('SELECT id, price FROM products').all() as Array<{ id: string; price: number }>);

    const stmt = db.prepare('UPDATE products SET price = ? WHERE id = ?');
    for (const r of rows) {
      stmt.run(Math.max(100, Math.round(r.price * factor)), r.id);
    }
    res.json({ success: true, updated: rows.length });
  });

  // ==========================
  // PERSONAL & PUBLIC LIBRARIES
  // ==========================

  // Public listing: NEVER returns private libraries
  app.get('/api/libraries/public', (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const includePrice = Boolean(req.authUser);
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const profFilter = typeof req.query.professionalType === 'string' ? req.query.professionalType : 'all';

    let sql = `
      SELECT l.*
      FROM libraries l
      JOIN users u ON u.id = l.user_id
      WHERE l.visibility = 'public' AND u.status = 'active'
    `;
    const params: string[] = [];

    if (profFilter === 'architect' || profFilter === 'seller') {
      sql += ` AND u.professional_type = ?`;
      params.push(profFilter);
    }

    if (q) {
      sql += ` AND (LOWER(l.name) LIKE ? OR LOWER(l.description) LIKE ? OR LOWER(u.name) LIKE ?)`;
      const like = `%${q}%`;
      params.push(like, like, like);
    }

    sql += ` ORDER BY l.updated_at DESC`;

    const libs = db.prepare(sql).all(...params) as unknown as DbLibraryRow[];
    res.json({
      libraries: libs.map((l) => hydrateLibrary(db, l, includePrice, false)),
    });
  });

  // Personal libraries of the authenticated user
  app.get('/api/libraries/mine', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const libs = db
      .prepare('SELECT * FROM libraries WHERE user_id = ? ORDER BY updated_at DESC')
      .all(req.authUser!.id) as unknown as DbLibraryRow[];

    res.json({
      libraries: libs.map((l) => hydrateLibrary(db, l, true, true)),
    });
  });

  // Single library detail: STRICT privacy check (private libraries strictly owner-only)
  app.get('/api/libraries/:id', (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const lib = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as DbLibraryRow | undefined;

    if (!lib) {
      res.status(404).json({ success: false, error: 'Biblioteca não encontrada.' });
      return;
    }

    if (lib.visibility === 'private') {
      if (!req.authUser || lib.user_id !== req.authUser.id) {
        res.status(403).json({
          success: false,
          code: 'PRIVATE_LIBRARY',
          error: 'Esta biblioteca é privada e só pode ser visualizada pelo proprietário.',
        });
        return;
      }
    }

    const includePrice = Boolean(req.authUser);
    res.json({
      library: hydrateLibrary(db, lib, includePrice, true),
    });
  });

  app.post('/api/libraries', jsonParser, requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const body = (req.body || {}) as {
      name?: string;
      description?: string;
      coverImage?: string;
      visibility?: string;
    };

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      res.status(400).json({ success: false, error: 'Informe um nome para a biblioteca.' });
      return;
    }

    const visibility: DbLibraryVisibility = body.visibility === 'public' ? 'public' : 'private';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const coverImage =
      typeof body.coverImage === 'string' && body.coverImage.trim()
        ? body.coverImage.trim()
        : '/src/assets/images/oro_hero_living_1794251818175.jpg';

    const id = `lib-${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO libraries (id, user_id, name, description, cover_image, visibility, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, req.authUser!.id, name, description, coverImage, visibility, now, now);

    const created = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as unknown as DbLibraryRow;
    res.status(201).json({
      success: true,
      library: hydrateLibrary(db, created, true, true),
    });
  });

  app.patch('/api/libraries/:id', jsonParser, requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const lib = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as DbLibraryRow | undefined;

    if (!lib) {
      res.status(404).json({ success: false, error: 'Biblioteca não encontrada.' });
      return;
    }
    if (lib.user_id !== req.authUser!.id) {
      res.status(403).json({ success: false, error: 'Apenas o proprietário pode editar esta biblioteca.' });
      return;
    }

    const body = (req.body || {}) as {
      name?: string;
      description?: string;
      coverImage?: string;
      visibility?: string;
    };

    const nextName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : lib.name;
    const nextDesc = typeof body.description === 'string' ? body.description.trim() : lib.description;
    const nextCover = typeof body.coverImage === 'string' && body.coverImage.trim() ? body.coverImage.trim() : lib.cover_image;
    const nextVisibility: DbLibraryVisibility =
      body.visibility === 'public' || body.visibility === 'private' ? body.visibility : lib.visibility;
    const now = new Date().toISOString();

    db.prepare(
      `UPDATE libraries SET name = ?, description = ?, cover_image = ?, visibility = ?, updated_at = ? WHERE id = ?`
    ).run(nextName, nextDesc, nextCover, nextVisibility, now, id);

    const updated = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as unknown as DbLibraryRow;
    res.json({
      success: true,
      library: hydrateLibrary(db, updated, true, true),
    });
  });

  app.delete('/api/libraries/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const lib = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as DbLibraryRow | undefined;

    if (!lib) {
      res.status(404).json({ success: false, error: 'Biblioteca não encontrada.' });
      return;
    }
    if (lib.user_id !== req.authUser!.id) {
      res.status(403).json({ success: false, error: 'Apenas o proprietário pode excluir esta biblioteca.' });
      return;
    }

    db.prepare('DELETE FROM libraries WHERE id = ?').run(id);
    res.json({ success: true });
  });

  app.post('/api/libraries/:id/products', jsonParser, requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const lib = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as DbLibraryRow | undefined;

    if (!lib) {
      res.status(404).json({ success: false, error: 'Biblioteca não encontrada.' });
      return;
    }
    if (lib.user_id !== req.authUser!.id) {
      res.status(403).json({ success: false, error: 'Apenas o proprietário pode adicionar produtos à biblioteca.' });
      return;
    }

    const body = (req.body || {}) as { productId?: string };
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    if (!productId) {
      res.status(400).json({ success: false, error: 'productId é obrigatório.' });
      return;
    }

    const product = db.prepare('SELECT id FROM products WHERE id = ? AND published = 1').get(productId) as
      | { id: string }
      | undefined;
    if (!product) {
      res.status(404).json({ success: false, error: 'Produto oficial não encontrado no catálogo.' });
      return;
    }

    const existingEntry = db
      .prepare('SELECT id FROM library_products WHERE library_id = ? AND product_id = ?')
      .get(id, productId) as { id: string } | undefined;

    if (!existingEntry) {
      const maxPosRow = db
        .prepare('SELECT COALESCE(MAX(position), -1) as maxPos FROM library_products WHERE library_id = ?')
        .get(id) as { maxPos: number };
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO library_products (id, library_id, product_id, position, added_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(`lp-${crypto.randomUUID().slice(0, 10)}`, id, productId, maxPosRow.maxPos + 1, now);
      db.prepare('UPDATE libraries SET updated_at = ? WHERE id = ?').run(now, id);
    }

    const updated = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as unknown as DbLibraryRow;
    res.json({
      success: true,
      library: hydrateLibrary(db, updated, true, true),
    });
  });

  app.delete('/api/libraries/:id/products/:productId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const productId = Array.isArray(req.params.productId) ? req.params.productId[0] : req.params.productId;
    const lib = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as DbLibraryRow | undefined;

    if (!lib) {
      res.status(404).json({ success: false, error: 'Biblioteca não encontrada.' });
      return;
    }
    if (lib.user_id !== req.authUser!.id) {
      res.status(403).json({ success: false, error: 'Apenas o proprietário pode remover produtos desta biblioteca.' });
      return;
    }

    db.prepare('DELETE FROM library_products WHERE library_id = ? AND product_id = ?').run(id, productId);
    normalizeProductIds(db, id);
    db.prepare('UPDATE libraries SET updated_at = ? WHERE id = ?').run(new Date().toISOString(), id);

    const updated = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as unknown as DbLibraryRow;
    res.json({
      success: true,
      library: hydrateLibrary(db, updated, true, true),
    });
  });

  app.put('/api/libraries/:id/products/reorder', jsonParser, requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const db = getDatabase();
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const lib = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as DbLibraryRow | undefined;

    if (!lib) {
      res.status(404).json({ success: false, error: 'Biblioteca não encontrada.' });
      return;
    }
    if (lib.user_id !== req.authUser!.id) {
      res.status(403).json({ success: false, error: 'Apenas o proprietário pode reordenar esta biblioteca.' });
      return;
    }

    const body = (req.body || {}) as { productIds?: string[] };
    const productIds = Array.isArray(body.productIds) ? body.productIds : [];
    const updatePos = db.prepare('UPDATE library_products SET position = ? WHERE library_id = ? AND product_id = ?');

    db.exec('BEGIN');
    try {
      productIds.forEach((pid, index) => {
        updatePos.run(index, id, pid);
      });
      normalizeProductIds(db, id);
      db.prepare('UPDATE libraries SET updated_at = ? WHERE id = ?').run(new Date().toISOString(), id);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }

    const updated = db.prepare('SELECT * FROM libraries WHERE id = ?').get(id) as unknown as DbLibraryRow;
    res.json({
      success: true,
      library: hydrateLibrary(db, updated, true, true),
    });
  });
}
