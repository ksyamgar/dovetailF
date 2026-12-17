'use client';

import React, { useState } from 'react';
import { BlogPost, ContentBlock, ContentBlockType, PublishStatus } from '@/types/project';
import { cmsStyles } from './AdminStyles';
import CloudinaryUploadButton from './CloudinaryUploadButton';
import { notify } from '@/lib/ui/notify';
import { confirmAction } from '@/lib/ui/confirm';
import InfoHint from './InfoHint';

interface Props {
  posts: BlogPost[];
  onSavePost: (post: BlogPost) => void;
  onDeletePost: (slug: string) => void;
}

const BLOCK_TYPES: { value: ContentBlockType; label: string }[] = [
  { value: 'heading', label: 'Heading' },
  { value: 'subheading', label: 'Sub-Heading' },
  { value: 'paragraph', label: 'Paragraph' },
  { value: 'bullet_list', label: 'Bullet List' },
  { value: 'numbered_list', label: 'Numbered List' },
  { value: 'image', label: 'Image' },
  { value: 'quote', label: 'Quote' },
];

async function deleteCloudUrlIfPresent(url?: string) {
  if (!url || !url.includes('res.cloudinary.com')) return;
  try {
    const res = await fetch('/api/cloudinary/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (res.ok) {
      notify.warn('Removed file from Cloudinary storage.');
    } else {
      notify.error('Failed to remove file from Cloudinary.');
    }
  } catch {
    notify.error('Network error removing file from Cloudinary.');
  }
}

export default function BlogTab({ posts, onSavePost, onDeletePost }: Props) {
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [dbMedia, setDbMedia] = useState<{ url: string; label: string }[]>([]);

  const toggleCoverPicker = async () => {
    setShowCoverPicker((v) => !v);
    if (dbMedia.length === 0) {
      try {
        const res = await fetch('/api/storage/usage');
        if (res.ok) {
          const json = await res.json();
          const list = (json.mediaAssets || [])
            .filter((m: { resource_type?: string; format?: string }) => m.resource_type === 'image' && m.format !== 'pdf')
            .map((m: { secure_url: string; public_id: string; caption?: string }) => ({
              url: m.secure_url,
              label: m.caption || m.public_id.split('/').pop() || 'image',
            }));
          setDbMedia(list);
        }
      } catch {
        // ignore
      }
    }
  };

  const openNew = () => {
    setEditing({
      id: `blog-${Date.now()}`,
      slug: '',
      title: '',
      category: 'Field Notes',
      author: 'Ar. Karan Sharma',
      publishedAt: new Date().toISOString().slice(0, 16),
      excerpt: '',
      coverImage: '',
      contentBlocks: [],
      publishStatus: 'published',
      readTime: '5 min read',
      seo: { autoThumbnail: true },
    });
  };

  const addBlock = (type: ContentBlockType) => {
    if (!editing) return;
    const block: ContentBlock = { id: `bb-${Date.now()}`, type };
    if (type === 'bullet_list' || type === 'numbered_list') block.items = ['Point 1', 'Point 2'];
    setEditing({ ...editing, contentBlocks: [...(editing.contentBlocks || []), block] });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.title.trim()) {
      notify.warn('Please enter a Journal Post title before saving.');
      return;
    }
    if (!editing.excerpt.trim()) {
      notify.info('Tip: Adding an Excerpt improves Journal card previews and SEO.');
    }
    if (['draft', 'hold', 'private'].includes(editing.publishStatus)) {
      notify.warn(`"${editing.title}" is set to ${editing.publishStatus.toUpperCase()} — hidden from public Journal.`);
    }
    const slug =
      editing.slug.trim() ||
      editing.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    onSavePost({ ...editing, slug });
    setEditing(null);
  };

  const blogFolderSlug = editing?.slug || 'general';

  return (
    <div style={cmsStyles.card}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h3 style={cmsStyles.sectionTitle}>
            Studio Journal &amp; Blog Posts (/blog)
            <InfoHint
              title="Essays, Field Notes & Monographs"
              summary="Publish articles, research notes, and downloadable or view-only PDF documents on your Studio Journal page."
              howToUse="Click '+ NEW JOURNAL POST', add a cover photo (or pick from your existing Media Library), attach an optional PDF, and build sections below."
            />
          </h3>
          <p style={{ ...cmsStyles.sectionSub, marginBottom: 0 }}>
            Publish research notes, architectural essays, and downloadable or view-only PDF monographs. Deleting removes hosted media files too.
          </p>
        </div>
        <button type="button" onClick={openNew} style={cmsStyles.btnPrimary}>
          + NEW JOURNAL POST
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {posts.map((post) => (
          <div
            key={post.id}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              padding: '14px',
              border: '1px solid var(--line)',
              background: '#faf9f6',
            }}
          >
            <div>
              <div style={{ fontFamily: 'var(--serif)', fontSize: '19px' }}>{post.title}</div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', marginTop: '4px' }}>
                {post.category} · {post.publishStatus.toUpperCase()} {post.pdf?.url ? `· PDF (${post.pdf.orientation})` : ''}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" onClick={() => setEditing(post)} style={cmsStyles.btnSecondary}>
                EDIT
              </button>
              <button
                type="button"
                onClick={async () => {
                  const confirmed = await confirmAction({
                    title: 'Delete Journal Post',
                    message: `Delete "${post.title}" and remove its uploaded Cloudinary files?`,
                    confirmLabel: 'DELETE POST',
                    tone: 'danger',
                  });
                  if (confirmed) {
                    onDeletePost(post.slug);
                  }
                }}
                style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
              >
                DELETE
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
          <form
            onSubmit={handleSubmit}
            style={{ width: '100%', maxWidth: '720px', background: '#fff', height: '100%', display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: '24px 28px', gap: '16px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--line)', paddingBottom: '14px' }}>
              <h2 style={{ fontFamily: 'var(--serif)', fontSize: '24px', margin: 0 }}>
                {editing.title || 'New Journal Post'}
              </h2>
              <button type="button" onClick={() => setEditing(null)} style={cmsStyles.btnSecondary}>
                CLOSE ×
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
              <div>
                <label style={cmsStyles.label}>TITLE</label>
                <input required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} style={cmsStyles.input} />
              </div>
              <div>
                <label style={cmsStyles.label}>SLUG</label>
                <input value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder="auto-generated" style={cmsStyles.input} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
              <div>
                <label style={cmsStyles.label}>CATEGORY</label>
                <input value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} style={cmsStyles.input} />
              </div>
              <div>
                <label style={cmsStyles.label}>AUTHOR</label>
                <input value={editing.author} onChange={(e) => setEditing({ ...editing, author: e.target.value })} style={cmsStyles.input} />
              </div>
              <div>
                <label style={cmsStyles.label}>STATUS</label>
                <select
                  value={editing.publishStatus}
                  onChange={(e) => setEditing({ ...editing, publishStatus: e.target.value as PublishStatus })}
                  style={cmsStyles.input}
                >
                  <option value="published">Published</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="hold">On Hold</option>
                  <option value="private">Private</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ ...cmsStyles.label, display: 'flex', alignItems: 'center' }}>
                ARTICLE COVER PHOTO
                <InfoHint
                  title="Journal Cover Image"
                  summary="Displayed at the top of the article and on Studio Journal listing cards."
                  howToUse="Click 'UPLOAD IMAGE' for a new photo, or click 'PICK DB' to reuse an existing project photo."
                />
              </label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {editing.coverImage && (
                  <img
                    src={editing.coverImage}
                    alt="Cover preview"
                    style={{ width: '56px', height: '38px', objectFit: 'cover', border: '1px solid var(--line)', flexShrink: 0, background: '#eae8e1' }}
                  />
                )}
                <input value={editing.coverImage} onChange={(e) => setEditing({ ...editing, coverImage: e.target.value })} style={cmsStyles.input} />
                <CloudinaryUploadButton
                  label="UPLOAD IMAGE"
                  accept="image/*"
                  folder={`dovetail-architecture/blog/${blogFolderSlug}`}
                  resourceType="image"
                  onUploaded={(url) => setEditing({ ...editing, coverImage: url })}
                />
                <button type="button" onClick={toggleCoverPicker} style={{ ...cmsStyles.btnSecondary, whiteSpace: 'nowrap' }}>
                  PICK DB
                </button>
                {editing.coverImage && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCloudUrlIfPresent(editing.coverImage);
                      setEditing({ ...editing, coverImage: '' });
                    }}
                    style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
                  >
                    CLEAR
                  </button>
                )}
              </div>
              {showCoverPicker && (
                <div style={{ marginTop: '8px', padding: '10px', background: '#faf9f6', border: '1px solid var(--line)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', color: 'var(--muted)' }}>
                      PICK COVER FROM MEDIA LIBRARY ({dbMedia.length})
                    </span>
                    <button type="button" onClick={() => setShowCoverPicker(false)} style={{ ...cmsStyles.btnSecondary, padding: '3px 8px', fontSize: '9px' }}>
                      CLOSE ×
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
                    {dbMedia.map((item, i) => (
                      <button
                        key={i}
                        type="button"
                        title={item.label}
                        onClick={() => {
                          setEditing({ ...editing, coverImage: item.url });
                          setShowCoverPicker(false);
                          notify.success('Blog cover image selected from DB.');
                        }}
                        style={{ padding: 0, border: '1px solid var(--line)', background: '#fff', cursor: 'pointer', aspectRatio: '1 / 1', overflow: 'hidden' }}
                      >
                        <img src={item.url} alt={item.label} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label style={cmsStyles.label}>EXCERPT / SUMMARY</label>
              <textarea rows={2} value={editing.excerpt} onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })} style={cmsStyles.textarea} />
            </div>

            {/* PDF Attachment Section */}
            <div style={{ padding: '14px', background: '#faf9f6', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label style={{ ...cmsStyles.label, marginBottom: 0 }}>BLOG PDF DOCUMENT (PORTRAIT / LANDSCAPE READER)</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  value={editing.pdf?.url || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      pdf: {
                        url: e.target.value,
                        title: editing.pdf?.title || '',
                        orientation: editing.pdf?.orientation || 'portrait',
                        allowDownload: editing.pdf?.allowDownload ?? true,
                      },
                    })
                  }
                  placeholder="PDF link or upload a file"
                  style={cmsStyles.input}
                />
                <CloudinaryUploadButton
                  label="UPLOAD PDF"
                  accept="application/pdf"
                  folder={`dovetail-architecture/blog/${blogFolderSlug}/pdfs`}
                  resourceType="raw"
                  onUploaded={(url) =>
                    setEditing({
                      ...editing,
                      pdf: {
                        url,
                        title: editing.pdf?.title || editing.title,
                        orientation: editing.pdf?.orientation || 'portrait',
                        allowDownload: editing.pdf?.allowDownload ?? true,
                      },
                    })
                  }
                />
                {editing.pdf?.url && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCloudUrlIfPresent(editing.pdf?.url);
                      setEditing({ ...editing, pdf: undefined });
                    }}
                    style={{ ...cmsStyles.btnSecondary, color: '#c62828' }}
                  >
                    REMOVE
                  </button>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '10px', alignItems: 'center' }}>
                <input
                  value={editing.pdf?.title || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      pdf: {
                        url: editing.pdf?.url || '',
                        title: e.target.value,
                        orientation: editing.pdf?.orientation || 'portrait',
                        allowDownload: editing.pdf?.allowDownload ?? true,
                      },
                    })
                  }
                  placeholder="PDF Display Title"
                  style={cmsStyles.input}
                />
                <select
                  value={editing.pdf?.orientation || 'portrait'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      pdf: {
                        url: editing.pdf?.url || '',
                        title: editing.pdf?.title || '',
                        orientation: e.target.value as 'portrait' | 'landscape',
                        allowDownload: editing.pdf?.allowDownload ?? true,
                      },
                    })
                  }
                  style={cmsStyles.input}
                >
                  <option value="portrait">Portrait PDF</option>
                  <option value="landscape">Landscape PDF</option>
                </select>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--mono)', fontSize: '10px' }}>
                  <input
                    type="checkbox"
                    checked={editing.pdf?.allowDownload ?? true}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        pdf: {
                          url: editing.pdf?.url || '',
                          title: editing.pdf?.title || '',
                          orientation: editing.pdf?.orientation || 'portrait',
                          allowDownload: e.target.checked,
                        },
                      })
                    }
                  />
                  ALLOW DOWNLOAD
                </label>
              </div>
            </div>

            {/* Content Blocks */}
            <div style={{ borderTop: '1px solid var(--line)', paddingTop: '12px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
                {BLOCK_TYPES.map((bt) => (
                  <button key={bt.value} type="button" onClick={() => addBlock(bt.value)} style={cmsStyles.btnSecondary}>
                    + {bt.label}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(editing.contentBlocks || []).map((b, idx) => (
                  <div key={b.id} style={{ padding: '10px', background: '#faf9f6', border: '1px solid var(--line)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', textTransform: 'uppercase' }}>{b.type}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (b.mediaUrl) await deleteCloudUrlIfPresent(b.mediaUrl);
                          setEditing({
                            ...editing,
                            contentBlocks: editing.contentBlocks.filter((x) => x.id !== b.id),
                          });
                        }}
                        style={{ ...cmsStyles.btnSecondary, padding: '2px 8px', color: '#c62828' }}
                      >
                        ×
                      </button>
                    </div>
                    {b.type === 'image' ? (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          value={b.mediaUrl || ''}
                          onChange={(e) => {
                            const next = [...editing.contentBlocks];
                            next[idx] = { ...b, mediaUrl: e.target.value };
                            setEditing({ ...editing, contentBlocks: next });
                          }}
                          placeholder="Image URL"
                          style={cmsStyles.input}
                        />
                        <CloudinaryUploadButton
                          label="UPLOAD"
                          folder={`dovetail-architecture/blog/${blogFolderSlug}`}
                          onUploaded={(url) => {
                            const next = [...editing.contentBlocks];
                            next[idx] = { ...b, mediaUrl: url };
                            setEditing({ ...editing, contentBlocks: next });
                          }}
                        />
                      </div>
                    ) : b.type === 'bullet_list' || b.type === 'numbered_list' ? (
                      <textarea
                        rows={3}
                        value={(b.items || []).join('\n')}
                        onChange={(e) => {
                          const next = [...editing.contentBlocks];
                          next[idx] = { ...b, items: e.target.value.split('\n') };
                          setEditing({ ...editing, contentBlocks: next });
                        }}
                        style={cmsStyles.textarea}
                      />
                    ) : (
                      <textarea
                        rows={b.type === 'paragraph' ? 3 : 2}
                        value={b.text || ''}
                        onChange={(e) => {
                          const next = [...editing.contentBlocks];
                          next[idx] = { ...b, text: e.target.value };
                          setEditing({ ...editing, contentBlocks: next });
                        }}
                        style={cmsStyles.textarea}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--line)' }}>
              <button type="button" onClick={() => setEditing(null)} style={cmsStyles.btnSecondary}>
                CANCEL
              </button>
              <button type="submit" style={cmsStyles.btnPrimary}>
                SAVE JOURNAL POST
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
