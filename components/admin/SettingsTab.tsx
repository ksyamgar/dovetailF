'use client';

import React, { useEffect, useState } from 'react';
import { SiteSettings } from '@/types/project';
import { cmsStyles } from './AdminStyles';
import CloudinaryUploadButton from './CloudinaryUploadButton';
import { notify } from '@/lib/ui/notify';
import InfoHint from './InfoHint';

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
            <label style={{ ...cmsStyles.label, display: 'flex', alignItems: 'center' }}>
              STUDIO LOGO IMAGE
              <InfoHint
                title="Studio Header & Footer Logo"
                summary="Appears in the top navigation bar and footer across all pages."
                howToUse="Click 'UPLOAD LOGO' to pick a PNG/SVG/WebP file. It automatically optimizes for fast loading."
              />
            </label>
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
        <h3 style={cmsStyles.sectionTitle}>
          Default Search Previews, Social Links &amp; Backup
          <InfoHint
            title="Default Google & WhatsApp Previews"
            summary="Sets the fallback title, description, and keywords when sharing studio links on WhatsApp, LinkedIn, or Google."
            howToUse="Fill in your studio's main description and click 'Save Settings'. Click 'Export JSON Backup' anytime to download a copy of all site content."
            align="right"
          />
        </h3>
        <p style={cmsStyles.sectionSub}>Fallback search/share descriptions and live sync status.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div>
            <label style={cmsStyles.label}>DEFAULT GOOGLE SEARCH TITLE</label>
            <input value={settings.seoDefaultTitle || ''} onChange={(e) => update('seoDefaultTitle', e.target.value)} style={cmsStyles.input} />
          </div>
          <div>
            <label style={cmsStyles.label}>DEFAULT GOOGLE SEARCH DESCRIPTION</label>
            <textarea rows={3} value={settings.seoDefaultDescription || ''} onChange={(e) => update('seoDefaultDescription', e.target.value)} style={cmsStyles.textarea} />
          </div>
          <div>
            <label style={cmsStyles.label}>SEARCH KEYWORDS (COMMA SEPARATED)</label>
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
              LIVE WEBSITE STORAGE: {supabaseConnected ? 'CONNECTED & AUTO-SYNCING' : 'OFFLINE DRAFT MODE'}
            </div>
            <div style={{ color: 'var(--muted)' }}>
              {supabaseConnected
                ? 'All changes save directly to your studio cloud database and immediately update the live website.'
                : 'Cloud database keys are not connected yet — edits are saved locally in this browser only.'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
            <button type="button" onClick={onSave} style={cmsStyles.btnPrimary}>
              SAVE SETTINGS
            </button>
            <button type="button" onClick={onExportBackup} style={cmsStyles.btnSecondary}>
              DOWNLOAD FULL BACKUP (.JSON)
            </button>
          </div>
        </div>
      </div>

      {/* Direct Email Replies Setup */}
      <div style={cmsStyles.card}>
        <h3 style={cmsStyles.sectionTitle}>
          Direct Email Sending Setup
          <InfoHint
            title="Reply to Clients from Inside CMS"
            summary="Lets you send replies directly from the Messages & Inquiries tab and enables 6-digit login verification codes via email."
            howToUse="Create a free API key at resend.com/api-keys, paste it here, and click Save Email Setup. Keep onboarding@resend.dev until you verify your studio domain."
          />
        </h3>
        <p style={cmsStyles.sectionSub}>
          Status: {emailCfg.configured ? 'ACTIVE (READY TO SEND EMAILS)' : 'NOT CONFIGURED'} — Reply to inquiries directly here without opening Outlook or Gmail.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label style={cmsStyles.label}>EMAIL SERVICE API KEY (RESEND)</label>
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
              <label style={cmsStyles.label}>SENDER NAME</label>
              <input
                value={emailCfg.fromName}
                onChange={(e) => setEmailCfg({ ...emailCfg, fromName: e.target.value })}
                style={cmsStyles.input}
              />
            </div>
            <div>
              <label style={cmsStyles.label}>SENDER EMAIL</label>
              <input
                value={emailCfg.fromEmail}
                onChange={(e) => setEmailCfg({ ...emailCfg, fromEmail: e.target.value })}
                placeholder="onboarding@resend.dev"
                style={cmsStyles.input}
              />
            </div>
          </div>
          <div>
            <label style={cmsStyles.label}>REPLY-TO STUDIO EMAIL</label>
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
            <div style={{ fontWeight: 600, marginBottom: '4px' }}>HOW TO SET UP FREE EMAIL SENDING (1 MINUTE):</div>
            <ol style={{ margin: 0, paddingLeft: '18px', color: 'var(--muted)' }}>
              <li>Sign up / log in at <a href="https://resend.com/api-keys" target="_blank" rel="noreferrer" style={{ color: 'var(--fg)', textDecoration: 'underline' }}>resend.com/api-keys</a> and click <strong>Create API Key</strong> (starts with <code>re_</code>).</li>
              <li>Paste that key into <strong>EMAIL SERVICE API KEY</strong> above and click <strong>SAVE EMAIL SETUP</strong> (saved safely on the server — no coding needed).</li>
              <li>Use <code>onboarding@resend.dev</code> as <strong>Sender Email</strong> for free testing, or verify your studio domain at <a href="https://resend.com/domains" target="_blank" rel="noreferrer" style={{ color: 'var(--fg)', textDecoration: 'underline' }}>resend.com/domains</a> to send directly from your studio email.</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Admin Security, Password & Email 2FA */}
      <div style={cmsStyles.card}>
        <h3 style={cmsStyles.sectionTitle}>
          Admin Login &amp; Email Verification (2FA)
          <InfoHint
            title="Admin Password & 2-Step Email Code"
            summary="Protects your admin portal with a personal username, password, and optional 6-digit one-time code sent to your email."
            howToUse="Enter your current password, type a new password (or change 2FA email), and click Save. Make sure Direct Email Sending above is active before enabling 2FA."
            align="right"
          />
        </h3>
        <p style={cmsStyles.sectionSub}>
          Change your admin password and optionally require a 6-digit email confirmation code at login.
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
