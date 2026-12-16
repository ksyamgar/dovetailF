import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { cookies } from 'next/headers';
import { Resend } from 'resend';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';

const COOKIE_NAME = 'dovetail_admin_session';

interface AdminAuthRecord {
  username: string;
  passwordHash?: string;
  salt?: string;
  requireEmail2FA?: boolean;
  adminEmail?: string;
}

interface OtpRecord {
  codeHash: string;
  expiresAt: number;
  purpose: 'login' | 'change_password';
}

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'dovetail-local-session-secret-change-me'
  );
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function signSessionToken(username: string): string {
  const exp = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
  const payload = `${username}:${exp}`;
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
  return `${payload}:${sig}`;
}

function verifySessionToken(token?: string): string | null {
  if (!token) return null;
  const parts = token.split(':');
  if (parts.length !== 3) return null;
  const [username, expStr, sig] = parts;
  if (Date.now() > Number(expStr)) return null;
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(`${username}:${expStr}`).digest('hex');
  if (sig !== expected) return null;
  return username;
}

async function getAdminAuthRecord(): Promise<AdminAuthRecord> {
  if (hasSupabaseAdmin && supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from('site_config')
      .select('data')
      .eq('id', 'admin_auth')
      .maybeSingle();
    if (data?.data) return data.data as AdminAuthRecord;
  }
  return {
    username: 'admin',
    requireEmail2FA: false,
    adminEmail: process.env.CONTACT_NOTIFICATION_EMAIL || 'Studio@dovetailarchitecture.in',
  };
}

async function getResendConfig(): Promise<{ apiKey: string; from: string; defaultTo: string }> {
  let dbCfg: { resendApiKey?: string; fromName?: string; fromEmail?: string; replyTo?: string } = {};
  if (hasSupabaseAdmin && supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from('site_config')
      .select('data')
      .eq('id', 'email_config')
      .maybeSingle();
    if (data?.data) dbCfg = data.data as typeof dbCfg;
  }
  const envKey = process.env.RESEND_API_KEY || '';
  const apiKey = dbCfg.resendApiKey || (envKey && !envKey.includes('your-resend') ? envKey : '');
  const from = `${dbCfg.fromName || 'Dovetail Architecture'} <${dbCfg.fromEmail || 'onboarding@resend.dev'}>`;
  const defaultTo = dbCfg.replyTo || process.env.CONTACT_NOTIFICATION_EMAIL || 'Studio@dovetailarchitecture.in';
  return { apiKey, from, defaultTo };
}

function checkPassword(input: string, record: AdminAuthRecord): boolean {
  if (record.passwordHash && record.salt) {
    return hashPassword(input, record.salt) === record.passwordHash;
  }
  const envPass = process.env.ADMIN_PASSWORD;
  if (envPass) return input === envPass;
  return input === 'admin' || input === 'dovetail2026' || input === 'admin123';
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return email;
  return `${local.slice(0, 2)}***@${domain}`;
}

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  const username = verifySessionToken(token);
  const record = await getAdminAuthRecord();
  const resendCfg = await getResendConfig();

  return NextResponse.json({
    authenticated: Boolean(username),
    username: username || record.username,
    requireEmail2FA: Boolean(record.requireEmail2FA),
    adminEmail: record.adminEmail || resendCfg.defaultTo,
    emailReady: Boolean(resendCfg.apiKey),
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body as { action: string };

    if (action === 'logout') {
      const res = NextResponse.json({ success: true });
      res.cookies.delete(COOKIE_NAME);
      return res;
    }

    const record = await getAdminAuthRecord();
    const resendCfg = await getResendConfig();

    if (action === 'login') {
      const u = String(body.username || '').trim().toLowerCase();
      const p = String(body.password || '').trim();
      const validUser = u === record.username.toLowerCase() || u === 'dovetail';

      if (!validUser || !checkPassword(p, record)) {
        return NextResponse.json({ success: false, error: 'Invalid Admin ID or Password.' }, { status: 401 });
      }

      // If Email 2FA is enabled and Resend is configured, send 6-digit OTP
      if (record.requireEmail2FA && resendCfg.apiKey && hasSupabaseAdmin && supabaseAdmin) {
        const code = String(crypto.randomInt(100000, 999999));
        const otp: OtpRecord = {
          codeHash: hashPassword(code, 'otp-salt'),
          expiresAt: Date.now() + 10 * 60 * 1000,
          purpose: 'login',
        };
        await supabaseAdmin
          .from('site_config')
          .upsert({ id: 'admin_otp', data: otp, updated_at: new Date().toISOString() }, { onConflict: 'id' });

        const toEmail = (record.adminEmail || resendCfg.defaultTo).trim().toLowerCase();
        const resend = new Resend(resendCfg.apiKey);
        const { error: sendError } = await resend.emails.send({
          from: resendCfg.from,
          to: [toEmail],
          subject: 'Dovetail CMS — Your 6-Digit Login Code',
          text: `Your Dovetail Admin Portal verification code is: ${code}\n\nThis code expires in 10 minutes.`,
        });

        if (sendError) {
          return NextResponse.json(
            {
              success: false,
              error: `Resend email error: ${sendError.message}. (On Resend free tier, 'From Email' must be onboarding@resend.dev and '2FA Email' must match your Resend account email unless your domain is verified.)`,
            },
            { status: 400 }
          );
        }

        return NextResponse.json({
          success: true,
          requiresOtp: true,
          maskedEmail: maskEmail(toEmail),
        });
      }

      const res = NextResponse.json({ success: true, requiresOtp: false });
      res.cookies.set(COOKIE_NAME, signSessionToken(record.username), {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });
      return res;
    }

    if (action === 'verify_otp') {
      const code = String(body.code || '').trim();
      if (!hasSupabaseAdmin || !supabaseAdmin) {
        return NextResponse.json({ success: false, error: 'Supabase required for OTP verification' }, { status: 400 });
      }
      const { data } = await supabaseAdmin.from('site_config').select('data').eq('id', 'admin_otp').maybeSingle();
      const otp = data?.data as OtpRecord | undefined;
      if (!otp || Date.now() > otp.expiresAt) {
        return NextResponse.json({ success: false, error: 'Code expired. Please log in again.' }, { status: 400 });
      }
      if (hashPassword(code, 'otp-salt') !== otp.codeHash) {
        return NextResponse.json({ success: false, error: 'Invalid 6-digit code.' }, { status: 401 });
      }

      await supabaseAdmin.from('site_config').delete().eq('id', 'admin_otp');
      const res = NextResponse.json({ success: true });
      res.cookies.set(COOKIE_NAME, signSessionToken(record.username), {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });
      return res;
    }

    if (action === 'change_password') {
      const { currentPassword, newPassword, newUsername, requireEmail2FA, adminEmail } = body as {
        currentPassword?: string;
        newPassword?: string;
        newUsername?: string;
        requireEmail2FA?: boolean;
        adminEmail?: string;
      };

      if (!currentPassword || !checkPassword(currentPassword, record)) {
        return NextResponse.json({ success: false, error: 'Current password is incorrect.' }, { status: 401 });
      }
      if (newPassword && newPassword.length < 8) {
        return NextResponse.json({ success: false, error: 'New password must be at least 8 characters.' }, { status: 400 });
      }

      const salt = record.salt || crypto.randomBytes(16).toString('hex');
      const nextRecord: AdminAuthRecord = {
        username: (newUsername || record.username || 'admin').trim(),
        salt: newPassword ? crypto.randomBytes(16).toString('hex') : salt,
        passwordHash: record.passwordHash,
        requireEmail2FA: requireEmail2FA ?? record.requireEmail2FA ?? false,
        adminEmail: (adminEmail || record.adminEmail || resendCfg.defaultTo).trim(),
      };
      if (newPassword) {
        nextRecord.passwordHash = hashPassword(newPassword, nextRecord.salt!);
      }

      if (!hasSupabaseAdmin || !supabaseAdmin) {
        return NextResponse.json({ success: false, error: 'Supabase connection required to save credentials.' }, { status: 400 });
      }

      await supabaseAdmin
        .from('site_config')
        .upsert({ id: 'admin_auth', data: nextRecord, updated_at: new Date().toISOString() }, { onConflict: 'id' });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Auth error' },
      { status: 500 }
    );
  }
}
