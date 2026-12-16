'use client';

import React, { useEffect, useState } from 'react';
import { SiteSettings } from '@/types/project';
import { cmsStyles } from './AdminStyles';
import CloudinaryUploadButton from './CloudinaryUploadButton';
import { notify } from '@/lib/ui/notify';

interface Props {
  settings: SiteSettings;
  supabaseConnected: boolean;
  onChange: (next: SiteSettings) => void;
  onSave: () => void;
  onExportBackup: () => void;
}

export default function SettingsTab({ settings, supabaseConnected, onChange, onSave, onExportBackup }: Props) {
  const [emailCfg, setEmailCfg] = useState({
    resendApiKey: '',
    fromName: 'Dovetail Architecture',
    fromEmail: 'onboarding@resend.dev',
    replyTo: settings.primaryEmail || 'Studio@dovetailarchitecture.in',
    configured: false,
  });
  const [emailSavedMsg, setEmailSavedMsg] = useState<string | null>(null);
  const [secCfg, setSecCfg] = useState({
    username: 'admin',
    adminEmail: settings.primaryEmail || 'Studio@dovetailarchitecture.in',
    requireEmail2FA: false,
    currentPassword: '',
    newPassword: '',
  });
  const [secMsg, setSecMsg] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    fetch('/api/email/send')
      .then((r) => r.json())
      .then((d) => {
        setEmailCfg((prev) => ({
          ...prev,
          fromName: d.fromName || prev.fromName,
          fromEmail: d.fromEmail || prev.fromEmail,
          replyTo: d.replyTo || prev.replyTo,
          configured: Boolean(d.configured),
        }));
      })
      .catch(() => {});

    fetch('/api/admin/auth')
      .then((r) => r.json())
      .then((d) => {
        setSecCfg((prev) => ({
          ...prev,
          username: d.username || prev.username,
          adminEmail: d.adminEmail || prev.adminEmail,
          requireEmail2FA: Boolean(d.requireEmail2FA),
        }));
      })
      .catch(() => {});
  }, []);

  const saveSecuritySettings = async () => {
    setSecMsg(null);
    if (secCfg.requireEmail2FA && !emailCfg.configured) {
      notify.warn('Warning: Email 2FA enabled without Resend Email configured — ensure email delivery works before signing out!');
    }
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'change_password',
          currentPassword: secCfg.currentPassword,
          newPassword: secCfg.newPassword || undefined,
          newUsername: secCfg.username,
          requireEmail2FA: secCfg.requireEmail2FA,
          adminEmail: secCfg.adminEmail,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSecCfg((prev) => ({ ...prev, currentPassword: '', newPassword: '' }));
        setSecMsg({ text: 'Admin credentials & 2FA updated in Supabase.', ok: true });
        notify.success('Admin credentials & 2FA updated in Supabase.');
      } else {
        const msg = json.error || 'Failed to update security settings.';
        setSecMsg({ text: msg, ok: false });
        notify.error(msg);
      }
    } catch {
      setSecMsg({ text: 'Network error updating security settings.', ok: false });
      notify.error('Network error updating security settings.');
    }
  };

  const saveEmailConfig = async () => {
    setEmailSavedMsg(null);
    try {
      const res = await fetch('/api/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_config',
          id: 'email_config',
          data: {
            ...(emailCfg.resendApiKey.trim() ? { resendApiKey: emailCfg.resendApiKey.trim() } : {}),
            fromName: emailCfg.fromName,
            fromEmail: emailCfg.fromEmail,
            replyTo: emailCfg.replyTo,
          },
        }),
      });
      if (res.ok) {
        setEmailCfg((prev) => ({ ...prev, configured: Boolean(prev.resendApiKey.trim() || prev.configured), resendApiKey: '' }));
        setEmailSavedMsg('Email configuration saved to Supabase.');
        notify.success('Email configuration saved to Supabase.');
      } else {
        notify.error('Failed to save email configuration.');
      }
    } catch {
      notify.error('Network error saving email configuration.');
    }
  };
  const update = <K extends keyof SiteSettings>(key: K, val: SiteSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
      <div style={cmsStyles.card}>
        <h3 style={cmsStyles.sectionTitle}>Studio Identity, Header & Footer</h3>
        <p style={cmsStyles.sectionSub}>Global brand, logo, address, and contact details rendered dynamically.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={cmsStyles.label}>PRACTICE NAME</label>
            <input value={settings.practiceName} onChange={(e) => update('practiceName', e.target.value)} style={cmsStyles.input} />
          </div>
          <div>
            <label style={cmsStyles.label}>LOGO IMAGE (CLOUDINARY)</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input value={settings.logoUrl || ''} onChange={(e) => update('logoUrl', e.target.value)} style={cmsStyles.input} />
              <CloudinaryUploadButton label="UPLOAD LOGO" folder="dovetail-architecture/brand" onUploaded={(url) => update('logoUrl', url)} />
            </div>
          </div>
          <div>
            <label style={cmsStyles.label}>TAGLINE / FOOTER TAGLINE</label>
            <input value={settings.footerTagline || settings.tagline} onChange={(e) => update('footerTagline', e.target.value)} style={cmsStyles.input} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={cmsStyles.label}>PRIMARY EMAIL</label>
              <input value={settings.primaryEmail} onChange={(e) => update('primaryEmail', e.target.value)} style={cmsStyles.input} />
            </div>
            <div>
              <label style={cmsStyles.label}>PRIMARY PHONE</label>
              <input value={settings.primaryPhone} onChange={(e) => update('primaryPhone', e.target.value)} style={cmsStyles.input} />
            </div>
          </div>
          <div>
            <label style={cmsStyles.label}>MAIN STUDIO TITLE</label>
            <input value={settings.mainStudioTitle || ''} onChange={(e) => update('mainStudioTitle', e.target.value)} style={cmsStyles.input} />
          </div>
          <div>
            <label style={cmsStyles.label}>MAIN STUDIO ADDRESS</label>
            <input value={settings.mainStudioAddress} onChange={(e) => update('mainStudioAddress', e.target.value)} style={cmsStyles.input} />
          </div>
          <div>
            <label style={cmsStyles.label}>COPYRIGHT TEXT</label>
            <input value={settings.copyrightText || ''} onChange={(e) => update('copyrightText', e.target.value)} style={cmsStyles.input} />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'var(--mono)', fontSize: '10.5px' }}>
            <input
              type="checkbox"
              checked={settings.showVisitorCounter !== false}
              onChange={(e) => update('showVisitorCounter', e.target.checked)}
            />
            SHOW VISITOR &amp; VIEW COUNTER IN FOOTER
          </label>
        </div>
      </div>

      <div style={cmsStyles.card}>
        <h3 style={cmsStyles.sectionTitle}>Default SEO, Social & Database</h3>
        <p style={cmsStyles.sectionSub}>Fallback OpenGraph metadata and persistence status.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={cmsStyles.label}>DEFAULT META TITLE</label>
            <input value={settings.seoDefaultTitle || ''} onChange={(e) => update('seoDefaultTitle', e.target.value)} style={cmsStyles.input} />
          </div>
          <div>
            <label style={cmsStyles.label}>DEFAULT META DESCRIPTION</label>
            <textarea rows={3} value={settings.seoDefaultDescription || ''} onChange={(e) => update('seoDefaultDescription', e.target.value)} style={cmsStyles.textarea} />
          </div>
          <div>
            <label style={cmsStyles.label}>SEO KEYWORDS (COMMA SEPARATED)</label>
            <input value={settings.seoKeywords || ''} onChange={(e) => update('seoKeywords', e.target.value)} style={cmsStyles.input} />
          </div>
          <div>
            <label style={cmsStyles.label}>INSTAGRAM URL</label>
            <input
              value={settings.socialLinks?.instagram || ''}
              onChange={(e) => update('socialLinks', { ...settings.socialLinks, instagram: e.target.value })}
              style={cmsStyles.input}
            />
          </div>
          <div>
            <label style={cmsStyles.label}>LINKEDIN URL</label>
            <input
              value={settings.socialLinks?.linkedin || ''}
              onChange={(e) => update('socialLinks', { ...settings.socialLinks, linkedin: e.target.value })}
              style={cmsStyles.input}
            />
          </div>

          <div style={{ padding: '12px', background: '#faf9f6', border: '1px solid var(--line)', fontFamily: 'var(--mono)', fontSize: '10.5px' }}>
            <div style={{ marginBottom: '4px', fontWeight: 600 }}>
              DATABASE: {supabaseConnected ? 'SUPABASE CONNECTED' : 'LOCAL STORAGE FALLBACK'}
            </div>
            <div style={{ color: 'var(--muted)' }}>
              {supabaseConnected
                ? 'All changes persist to Supabase PostgreSQL and invalidate public page caches.'
                : 'Ensure Supabase keys are in .env.local and scripts/schema.sql has been executed.'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
            <button type="button" onClick={onSave} style={cmsStyles.btnPrimary}>
              SAVE SETTINGS
            </button>
            <button type="button" onClick={onExportBackup} style={cmsStyles.btnSecondary}>
              EXPORT JSON BACKUP
            </button>
          </div>
        </div>
      </div>

      {/* In-CMS Email Setup (Resend) */}
      <div style={cmsStyles.card}>
        <h3 style={cmsStyles.sectionTitle}>In-CMS Email Setup (Resend)</h3>
        <p style={cmsStyles.sectionSub}>
          Status: {emailCfg.configured ? 'CONFIGURED (READY TO SEND FROM INBOX)' : 'NOT CONFIGURED'} — Send replies directly from Messages without Outlook.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={cmsStyles.label}>RESEND API KEY</label>
            <input
              type="password"
              value={emailCfg.resendApiKey}
              onChange={(e) => setEmailCfg({ ...emailCfg, resendApiKey: e.target.value })}
              placeholder={emailCfg.configured ? '•••••••• (Saved — enter new key to replace)' : 're_xxxxxxxxx'}
              style={cmsStyles.input}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={cmsStyles.label}>FROM NAME</label>
              <input
                value={emailCfg.fromName}
                onChange={(e) => setEmailCfg({ ...emailCfg, fromName: e.target.value })}
                style={cmsStyles.input}
              />
            </div>
            <div>
              <label style={cmsStyles.label}>FROM EMAIL</label>
              <input
                value={emailCfg.fromEmail}
                onChange={(e) => setEmailCfg({ ...emailCfg, fromEmail: e.target.value })}
                placeholder="onboarding@resend.dev"
                style={cmsStyles.input}
              />
            </div>
          </div>
          <div>
            <label style={cmsStyles.label}>REPLY-TO EMAIL</label>
            <input
              value={emailCfg.replyTo}
              onChange={(e) => setEmailCfg({ ...emailCfg, replyTo: e.target.value })}
              style={cmsStyles.input}
            />
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button type="button" onClick={saveEmailConfig} style={cmsStyles.btnPrimary}>
              SAVE EMAIL SETUP
            </button>
            {emailSavedMsg && (
              <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: '#2e7d32' }}>{emailSavedMsg}</span>
            )}
          </div>

          <div style={{ padding: '12px', background: '#faf9f6', border: '1px solid var(--line)', fontFamily: 'var(--mono)', fontSize: '10.5px', lineHeight: 1.65 }}>
            <div style={{ fontWeight: 600, marginBottom: '4px' }}>HOW TO GET &amp; ADD YOUR RESEND API KEY:</div>
            <ol style={{ margin: 0, paddingLeft: '18px', color: 'var(--muted)' }}>
              <li>Sign up / log in at <a href="https://resend.com/api-keys" target="_blank" rel="noreferrer" style={{ color: 'var(--fg)', textDecoration: 'underline' }}>resend.com/api-keys</a> and click <strong>Create API Key</strong> (starts with <code>re_</code>).</li>
              <li>Paste the key into <strong>RESEND API KEY</strong> above and click <strong>SAVE EMAIL SETUP</strong> (stored in Supabase — no code or <code>.env</code> edit needed).</li>
              <li>Use <code>onboarding@resend.dev</code> as <strong>From Email</strong> for free testing, or verify your domain at <a href="https://resend.com/domains" target="_blank" rel="noreferrer" style={{ color: 'var(--fg)', textDecoration: 'underline' }}>resend.com/domains</a> to send from your studio email.</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Admin Security, Password & Email 2FA */}
      <div style={cmsStyles.card}>
        <h3 style={cmsStyles.sectionTitle}>Admin Security &amp; Email 2FA</h3>
        <p style={cmsStyles.sectionSub}>
          Change CMS password (salted scrypt hash in Supabase) and enable 6-digit email verification code on login.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={cmsStyles.label}>ADMIN USERNAME</label>
              <input
                value={secCfg.username}
                onChange={(e) => setSecCfg({ ...secCfg, username: e.target.value })}
                style={cmsStyles.input}
              />
            </div>
            <div>
              <label style={cmsStyles.label}>2FA VERIFICATION EMAIL</label>
              <input
                type="email"
                value={secCfg.adminEmail}
                onChange={(e) => setSecCfg({ ...secCfg, adminEmail: e.target.value })}
                style={cmsStyles.input}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={cmsStyles.label}>CURRENT PASSWORD (REQUIRED)</label>
              <input
                type="password"
                value={secCfg.currentPassword}
                onChange={(e) => setSecCfg({ ...secCfg, currentPassword: e.target.value })}
                placeholder="Enter current password"
                style={cmsStyles.input}
              />
            </div>
            <div>
              <label style={cmsStyles.label}>NEW PASSWORD (MIN 8 CHARS)</label>
              <input
                type="password"
                value={secCfg.newPassword}
                onChange={(e) => setSecCfg({ ...secCfg, newPassword: e.target.value })}
                placeholder="Leave blank to keep current"
                style={cmsStyles.input}
              />
            </div>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'var(--mono)', fontSize: '10.5px' }}>
            <input
              type="checkbox"
              checked={secCfg.requireEmail2FA}
              onChange={(e) => setSecCfg({ ...secCfg, requireEmail2FA: e.target.checked })}
            />
            REQUIRE 6-DIGIT EMAIL CODE ON LOGIN (USES RESEND ABOVE)
          </label>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button type="button" onClick={saveSecuritySettings} style={cmsStyles.btnPrimary}>
              UPDATE PASSWORD &amp; SECURITY
            </button>
            {secMsg && (
              <span style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: secMsg.ok ? '#2e7d32' : '#c62828' }}>
                {secMsg.text}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
