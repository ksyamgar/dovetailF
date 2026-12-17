'use client';

import React, { useState } from 'react';
import { ApproachPageContent, ContactPageContent, BlogPost } from '@/types/project';
import { cmsStyles } from './AdminStyles';
import CloudinaryUploadButton from './CloudinaryUploadButton';
import InfoHint from './InfoHint';

interface Props {
  approach: ApproachPageContent;
  contact: ContactPageContent;
  blogPosts?: BlogPost[];
  onChangeApproach: (next: ApproachPageContent) => void;
  onChangeContact: (next: ContactPageContent) => void;
  onSaveApproach: () => void;
  onSaveContact: () => void;
}

export default function PagesTab({
  approach,
  contact,
  blogPosts = [],
  onChangeApproach,
  onChangeContact,
  onSaveApproach,
  onSaveContact,
}: Props) {
  const [subTab, setSubTab] = useState<'approach' | 'contact'>('approach');

  const addPillar = () => {
    onChangeApproach({
      ...approach,
      pillars: [
        ...approach.pillars,
        { id: `p-${Date.now()}`, indexLabel: `0${approach.pillars.length + 1}`, title: 'New Methodology Pillar', tagline: '', description: '' },
      ],
    });
  };

  const addPublication = () => {
    onChangeApproach({
      ...approach,
      publications: [
        ...(approach.publications || []),
        { id: `pub-${Date.now()}`, label: `FIELD PUBLICATION 0${(approach.publications || []).length + 1}`, title: 'New Research Note', summary: '' },
      ],
    });
  };

  const existingPubTitles = new Set(
    (approach.publications || []).map((p) => p.title.trim().toLowerCase())
  );
  const availableBlogs = blogPosts.filter(
    (b) => !existingPubTitles.has(b.title.trim().toLowerCase())
  );

  const addFromBlog = (slug: string) => {
    const post = blogPosts.find((b) => b.slug === slug);
    if (!post) return;
    onChangeApproach({
      ...approach,
      publications: [
        ...(approach.publications || []),
        {
          id: `pub-${Date.now()}`,
          label: `FIELD PUBLICATION 0${(approach.publications || []).length + 1}`,
          title: post.title,
          summary: post.excerpt || '',
        },
      ],
    });
  };

  const addStudio = () => {
    onChangeContact({
      ...contact,
      studios: [
        ...contact.studios,
        { id: `s-${Date.now()}`, name: 'New Studio Desk', address: '', phone: '', email: '', lat: 32.1196, lng: 76.5399 },
      ],
    });
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        <button type="button" onClick={() => setSubTab('approach')} style={subTab === 'approach' ? cmsStyles.btnPrimary : cmsStyles.btnSecondary}>
          APPROACH PAGE (/approach)
        </button>
        <button type="button" onClick={() => setSubTab('contact')} style={subTab === 'contact' ? cmsStyles.btnPrimary : cmsStyles.btnSecondary}>
          CONTACT PAGE (/contact)
        </button>
      </div>

      {subTab === 'approach' ? (
        <div style={cmsStyles.card}>
          <h3 style={cmsStyles.sectionTitle}>
            Approach Page Content
            <InfoHint
              title="Practice Philosophy & Publications"
              summary="Controls the text, 3-pillar methodology cards, photos, and research publications shown on /approach."
              howToUse="Edit text directly, add new pillars or import existing Journal articles under Field Publications, then click 'SAVE APPROACH PAGE'."
            />
          </h3>
          <p style={cmsStyles.sectionSub}>Customize practice philosophy, pillars, quotes, images, and field publications.</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
              <div>
                <label style={cmsStyles.label}>EYEBROW</label>
                <input value={approach.heroEyebrow} onChange={(e) => onChangeApproach({ ...approach, heroEyebrow: e.target.value })} style={cmsStyles.input} />
              </div>
              <div>
                <label style={cmsStyles.label}>HERO TITLE</label>
                <textarea rows={2} value={approach.heroTitle} onChange={(e) => onChangeApproach({ ...approach, heroTitle: e.target.value })} style={cmsStyles.textarea} />
              </div>
            </div>

            <div>
              <label style={cmsStyles.label}>HERO SUBTITLE</label>
              <textarea rows={2} value={approach.heroSubtitle} onChange={(e) => onChangeApproach({ ...approach, heroSubtitle: e.target.value })} style={cmsStyles.textarea} />
            </div>

            <div>
              <label style={cmsStyles.label}>METHODOLOGY ESSAY</label>
              <textarea rows={3} value={approach.methodologyText} onChange={(e) => onChangeApproach({ ...approach, methodologyText: e.target.value })} style={cmsStyles.textarea} />
            </div>

            {/* Pillars */}
            <div style={{ borderTop: '1px solid var(--line)', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <label style={{ ...cmsStyles.label, marginBottom: 0 }}>PRACTICE PILLARS ({approach.pillars.length})</label>
                <button type="button" onClick={addPillar} style={cmsStyles.btnSecondary}>+ ADD PILLAR</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {approach.pillars.map((pillar, idx) => (
                  <div key={pillar.id} style={{ padding: '12px', background: '#faf9f6', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr 2fr auto', gap: '8px' }}>
                      <input
                        value={pillar.indexLabel || ''}
                        onChange={(e) => {
                          const next = [...approach.pillars];
                          next[idx] = { ...pillar, indexLabel: e.target.value };
                          onChangeApproach({ ...approach, pillars: next });
                        }}
                        style={cmsStyles.input}
                        placeholder="01 / PLACE"
                      />
                      <input
                        value={pillar.title}
                        onChange={(e) => {
                          const next = [...approach.pillars];
                          next[idx] = { ...pillar, title: e.target.value };
                          onChangeApproach({ ...approach, pillars: next });
                        }}
                        style={cmsStyles.input}
                        placeholder="Pillar title"
                      />
                      <input
                        value={pillar.tagline || ''}
                        onChange={(e) => {
                          const next = [...approach.pillars];
                          next[idx] = { ...pillar, tagline: e.target.value };
                          onChangeApproach({ ...approach, pillars: next });
                        }}
                        style={cmsStyles.input}
                        placeholder="Tagline"
                      />
                      <button
                        type="button"
                        onClick={() => onChangeApproach({ ...approach, pillars: approach.pillars.filter((p) => p.id !== pillar.id) })}
                        style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
                      >
                        REMOVE
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={pillar.description}
                      onChange={(e) => {
                        const next = [...approach.pillars];
                        next[idx] = { ...pillar, description: e.target.value };
                        onChangeApproach({ ...approach, pillars: next });
                      }}
                      style={cmsStyles.textarea}
                      placeholder="Primary paragraph"
                    />
                    <input
                      value={pillar.quote || ''}
                      onChange={(e) => {
                        const next = [...approach.pillars];
                        next[idx] = { ...pillar, quote: e.target.value };
                        onChangeApproach({ ...approach, pillars: next });
                      }}
                      style={cmsStyles.input}
                      placeholder="Optional blockquote"
                    />
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        value={pillar.image || ''}
                        onChange={(e) => {
                          const next = [...approach.pillars];
                          next[idx] = { ...pillar, image: e.target.value };
                          onChangeApproach({ ...approach, pillars: next });
                        }}
                        style={cmsStyles.input}
                        placeholder="Optional pillar image URL"
                      />
                      <CloudinaryUploadButton
                        label="UPLOAD IMAGE"
                        folder="dovetail-architecture/pages/approach"
                        onUploaded={(url) => {
                          const next = [...approach.pillars];
                          next[idx] = { ...pillar, image: url };
                          onChangeApproach({ ...approach, pillars: next });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Publications */}
            <div style={{ borderTop: '1px solid var(--line)', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <label style={{ ...cmsStyles.label, marginBottom: 0 }}>FIELD PUBLICATIONS ({(approach.publications || []).length})</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {availableBlogs.length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) addFromBlog(e.target.value);
                      }}
                      style={{ ...cmsStyles.input, width: 'auto', padding: '7px 10px' }}
                    >
                      <option value="">+ ADD FROM JOURNAL ({availableBlogs.length})</option>
                      {availableBlogs.map((b) => (
                        <option key={b.slug} value={b.slug}>
                          {b.title}
                        </option>
                      ))}
                    </select>
                  )}
                  <button type="button" onClick={addPublication} style={cmsStyles.btnSecondary}>+ ADD PUBLICATION</button>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(approach.publications || []).map((pub, idx) => (
                  <div key={pub.id} style={{ padding: '12px', background: '#faf9f6', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: '8px' }}>
                      <input
                        value={pub.label}
                        onChange={(e) => {
                          const next = [...(approach.publications || [])];
                          next[idx] = { ...pub, label: e.target.value };
                          onChangeApproach({ ...approach, publications: next });
                        }}
                        style={cmsStyles.input}
                      />
                      <input
                        value={pub.title}
                        onChange={(e) => {
                          const next = [...(approach.publications || [])];
                          next[idx] = { ...pub, title: e.target.value };
                          onChangeApproach({ ...approach, publications: next });
                        }}
                        style={cmsStyles.input}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onChangeApproach({
                            ...approach,
                            publications: (approach.publications || []).filter((x) => x.id !== pub.id),
                          })
                        }
                        style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
                      >
                        REMOVE
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={pub.summary}
                      onChange={(e) => {
                        const next = [...(approach.publications || [])];
                        next[idx] = { ...pub, summary: e.target.value };
                        onChangeApproach({ ...approach, publications: next });
                      }}
                      style={cmsStyles.textarea}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ marginTop: '20px' }}>
            <button type="button" onClick={onSaveApproach} style={cmsStyles.btnPrimary}>
              SAVE APPROACH PAGE
            </button>
          </div>
        </div>
      ) : (
        <div style={cmsStyles.card}>
          <h3 style={cmsStyles.sectionTitle}>
            Contact Page Content
            <InfoHint
              title="Contact Page & Studio Locations"
              summary="Updates the headline, studio hours, timezone, and office address cards shown on /contact."
              howToUse="Edit fields or add satellite studio offices below, then click 'SAVE CONTACT PAGE'."
            />
          </h3>
          <p style={cmsStyles.sectionSub}>Customize inquiry copy, studio hours, timezone, and office locations.</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px' }}>
              <div>
                <label style={cmsStyles.label}>EYEBROW</label>
                <input value={contact.heroEyebrow} onChange={(e) => onChangeContact({ ...contact, heroEyebrow: e.target.value })} style={cmsStyles.input} />
              </div>
              <div>
                <label style={cmsStyles.label}>HERO TITLE</label>
                <textarea rows={2} value={contact.heroTitle} onChange={(e) => onChangeContact({ ...contact, heroTitle: e.target.value })} style={cmsStyles.textarea} />
              </div>
            </div>

            <div>
              <label style={cmsStyles.label}>HERO SUBTITLE</label>
              <textarea rows={2} value={contact.heroSubtitle} onChange={(e) => onChangeContact({ ...contact, heroSubtitle: e.target.value })} style={cmsStyles.textarea} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={cmsStyles.label}>OFFICE HOURS</label>
                <input value={contact.officeHours} onChange={(e) => onChangeContact({ ...contact, officeHours: e.target.value })} style={cmsStyles.input} />
              </div>
              <div>
                <label style={cmsStyles.label}>TIMEZONE</label>
                <input value={contact.timezone || ''} onChange={(e) => onChangeContact({ ...contact, timezone: e.target.value })} style={cmsStyles.input} />
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--line)', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <label style={{ ...cmsStyles.label, marginBottom: 0 }}>STUDIO LOCATIONS ({contact.studios.length})</label>
                <button type="button" onClick={addStudio} style={cmsStyles.btnSecondary}>+ ADD STUDIO</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {contact.studios.map((st, idx) => (
                  <div key={st.id} style={{ padding: '12px', background: '#faf9f6', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        value={st.name}
                        onChange={(e) => {
                          const next = [...contact.studios];
                          next[idx] = { ...st, name: e.target.value };
                          onChangeContact({ ...contact, studios: next });
                        }}
                        style={cmsStyles.input}
                        placeholder="Studio Name"
                      />
                      <button
                        type="button"
                        onClick={() => onChangeContact({ ...contact, studios: contact.studios.filter((s) => s.id !== st.id) })}
                        style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
                      >
                        REMOVE
                      </button>
                    </div>
                    <input
                      value={st.address}
                      onChange={(e) => {
                        const next = [...contact.studios];
                        next[idx] = { ...st, address: e.target.value };
                        onChangeContact({ ...contact, studios: next });
                      }}
                      style={cmsStyles.input}
                      placeholder="Address"
                    />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px' }}>
                      <input
                        value={st.phone}
                        onChange={(e) => {
                          const next = [...contact.studios];
                          next[idx] = { ...st, phone: e.target.value };
                          onChangeContact({ ...contact, studios: next });
                        }}
                        style={cmsStyles.input}
                        placeholder="Phone"
                      />
                      <input
                        value={st.email}
                        onChange={(e) => {
                          const next = [...contact.studios];
                          next[idx] = { ...st, email: e.target.value };
                          onChangeContact({ ...contact, studios: next });
                        }}
                        style={cmsStyles.input}
                        placeholder="Email"
                      />
                      <input
                        type="number"
                        step="0.0001"
                        value={st.lat}
                        onChange={(e) => {
                          const next = [...contact.studios];
                          next[idx] = { ...st, lat: parseFloat(e.target.value) || 0 };
                          onChangeContact({ ...contact, studios: next });
                        }}
                        style={cmsStyles.input}
                        placeholder="Lat"
                      />
                      <input
                        type="number"
                        step="0.0001"
                        value={st.lng}
                        onChange={(e) => {
                          const next = [...contact.studios];
                          next[idx] = { ...st, lng: parseFloat(e.target.value) || 0 };
                          onChangeContact({ ...contact, studios: next });
                        }}
                        style={cmsStyles.input}
                        placeholder="Lng"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ marginTop: '20px' }}>
            <button type="button" onClick={onSaveContact} style={cmsStyles.btnPrimary}>
              SAVE CONTACT PAGE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
