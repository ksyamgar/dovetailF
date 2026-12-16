import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { supabaseAdmin, hasSupabaseAdmin } from '@/lib/supabase/server';

interface EmailConfig {
  resendApiKey?: string;
  fromName?: string;
  fromEmail?: string;
  replyTo?: string;
}

async function getEmailConfig(): Promise<EmailConfig> {
  let dbCfg: EmailConfig = {};
  if (hasSupabaseAdmin && supabaseAdmin) {
    try {
      const { data } = await supabaseAdmin
        .from('site_config')
        .select('data')
        .eq('id', 'email_config')
        .maybeSingle();
      if (data?.data) dbCfg = data.data as EmailConfig;
    } catch {
      // ignore
    }
  }

  const envKey = process.env.RESEND_API_KEY || '';
  const validEnvKey = envKey && !envKey.includes('your-resend') ? envKey : '';

  return {
    resendApiKey: dbCfg.resendApiKey || validEnvKey,
    fromName: dbCfg.fromName || 'Dovetail Architecture',
    fromEmail: dbCfg.fromEmail || 'onboarding@resend.dev',
    replyTo: dbCfg.replyTo || process.env.CONTACT_NOTIFICATION_EMAIL || 'Studio@dovetailarchitecture.in',
  };
}

export async function GET() {
  const cfg = await getEmailConfig();
  return NextResponse.json({
    configured: Boolean(cfg.resendApiKey),
    fromName: cfg.fromName,
    fromEmail: cfg.fromEmail,
    replyTo: cfg.replyTo,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { to, subject, text, inquiryId } = body as {
      to: string;
      subject: string;
      text: string;
      inquiryId?: string;
    };

    if (!to || !subject || !text) {
      return NextResponse.json(
        { success: false, error: 'Recipient, subject, and message body are required' },
        { status: 400 }
      );
    }

    const cfg = await getEmailConfig();
    if (!cfg.resendApiKey) {
      return NextResponse.json(
        {
          success: false,
          error: 'Email is not configured yet. Add your Resend API Key in Settings → Email Setup (or .env.local).',
        },
        { status: 400 }
      );
    }

    const resend = new Resend(cfg.resendApiKey);
    const { data, error } = await resend.emails.send({
      from: `${cfg.fromName} <${cfg.fromEmail}>`,
      to: [to],
      replyTo: cfg.replyTo,
      subject,
      text,
    });

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message || 'Resend delivery failed' },
        { status: 500 }
      );
    }

    if (inquiryId && hasSupabaseAdmin && supabaseAdmin) {
      await supabaseAdmin.from('inquiries').update({ status: 'read' }).eq('id', inquiryId);
    }

    return NextResponse.json({ success: true, id: data?.id });
  } catch (err: unknown) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to send email' },
      { status: 500 }
    );
  }
}
