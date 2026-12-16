import React from 'react';
import type { Metadata } from 'next';
import { ContactForm } from '@/components/contact/ContactForm';
import { getContactContent, getSiteSettings, getPageSeo } from '@/lib/data/site';

export const revalidate = 30;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo('contact');
  return {
    title: seo?.metaTitle || 'Contact — Dovetail Architecture',
    description:
      seo?.metaDescription ||
      'Reach out to our studios across the Himalayas. Main studio in Palampur, H.P.',
    keywords: seo?.keywords ? seo.keywords.split(',').map((k) => k.trim()) : undefined,
  };
}

export default async function ContactPage() {
  const [contact, settings] = await Promise.all([getContactContent(), getSiteSettings()]);
  const primaryStudio = contact.studios[0];

  return (
    <div className="contact-page" style={{ maxWidth: '1440px', margin: '100px auto 80px', padding: '0 48px' }}>
      {/* Hero */}
      <section style={{ borderBottom: '1px solid var(--line)', paddingBottom: '60px', marginBottom: '60px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '60px', alignItems: 'end' }}>
          <div>
            <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', letterSpacing: '0.14em', color: 'var(--muted)' }}>
              {contact.heroEyebrow}
            </span>
            <h1 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(48px, 6vw, 84px)', fontWeight: 400, lineHeight: 1.05, margin: '16px 0 24px', whiteSpace: 'pre-line' }}>
              {contact.heroTitle}
            </h1>
            <p style={{ fontSize: '16px', lineHeight: 1.85, color: '#444', maxWidth: '640px' }}>
              {contact.heroSubtitle}
            </p>
          </div>

          <div style={{ borderLeft: '1px solid var(--line)', paddingLeft: '40px', fontFamily: 'var(--mono)', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <div style={{ color: 'var(--muted)', fontSize: '10px', marginBottom: '2px' }}>PRIMARY STUDIO</div>
              <div>
                {(primaryStudio?.lat ?? settings.coordinates.lat).toFixed(4)}°N{' '}
                {(primaryStudio?.lng ?? settings.coordinates.lng).toFixed(4)}°E
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--muted)', fontSize: '10px', marginBottom: '2px' }}>ALTITUDE</div>
              <div>{settings.coordinates.alt || '1,312 m ASL'}</div>
            </div>
            <div>
              <div style={{ color: 'var(--muted)', fontSize: '10px', marginBottom: '2px' }}>TIMEZONE</div>
              <div>{contact.timezone || 'IST · UTC +5:30'}</div>
            </div>
            <div>
              <div style={{ color: 'var(--muted)', fontSize: '10px', marginBottom: '2px' }}>OFFICE HOURS</div>
              <div>{contact.officeHours}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid: Form & Studio Details */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '80px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--mono)', fontSize: '11px', letterSpacing: '0.16em', color: 'var(--muted)', marginBottom: '28px' }}>
            PROJECT ENQUIRY FORM
          </h2>
          <ContactForm />
        </div>

        <div>
          <h2 style={{ fontFamily: 'var(--mono)', fontSize: '11px', letterSpacing: '0.16em', color: 'var(--muted)', marginBottom: '28px' }}>
            STUDIO LOCATIONS & DIRECT CHANNELS
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            {contact.studios.map((st) => (
              <div key={st.id} style={{ borderTop: '1px solid var(--line)', paddingTop: '20px' }}>
                <h3 style={{ fontFamily: 'var(--serif)', fontSize: '22px', marginBottom: '8px' }}>
                  {st.name}
                </h3>
                <p style={{ fontSize: '13px', color: '#555', lineHeight: 1.7 }}>
                  {st.address}
                </p>
                {(st.phone || st.email) && (
                  <div style={{ fontFamily: 'var(--mono)', fontSize: '11.5px', marginTop: '8px', color: 'var(--muted)' }}>
                    {st.email && <div>{st.email}</div>}
                    {st.phone && <div>{st.phone}</div>}
                  </div>
                )}
              </div>
            ))}

            <div style={{ borderTop: '1px solid var(--line)', paddingTop: '20px' }}>
              <h3 style={{ fontFamily: 'var(--serif)', fontSize: '22px', marginBottom: '8px' }}>
                Direct Correspondence
              </h3>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div>
                  Email:{' '}
                  <a href={`mailto:${settings.primaryEmail}`} style={{ textDecoration: 'underline' }}>
                    {settings.primaryEmail}
                  </a>
                </div>
                <div>
                  Phone:{' '}
                  <a href={`tel:${settings.primaryPhone.replace(/\s+/g, '')}`} style={{ textDecoration: 'underline' }}>
                    {settings.primaryPhone}
                  </a>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--line)', paddingTop: '20px' }}>
              <h3 style={{ fontFamily: 'var(--serif)', fontSize: '22px', marginBottom: '8px' }}>
                Social & Press
              </h3>
              <div style={{ display: 'flex', gap: '20px', fontFamily: 'var(--mono)', fontSize: '12px' }}>
                {settings.socialLinks?.instagram && (
                  <a href={settings.socialLinks.instagram} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>
                    Instagram &#8599;
                  </a>
                )}
                {settings.socialLinks?.linkedin && (
                  <a href={settings.socialLinks.linkedin} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>
                    LinkedIn &#8599;
                  </a>
                )}
                {settings.socialLinks?.youtube && (
                  <a href={settings.socialLinks.youtube} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline' }}>
                    YouTube &#8599;
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
