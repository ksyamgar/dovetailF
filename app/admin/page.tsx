'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Project,
  BlogPost,
  SiteSettings,
  VisualizationSettings,
  ApproachPageContent,
  ContactPageContent,
  InquirySubmission,
} from '@/types/project';
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_VISUALIZATION_SETTINGS,
  DEFAULT_APPROACH_CONTENT,
  DEFAULT_CONTACT_CONTENT,
  DEFAULT_BLOG_POSTS,
  DEFAULT_INQUIRIES,
  getInitialProjects,
  getInitialBlogPosts,
  loadCmsState,
  saveCmsState,
} from '@/lib/cms/store';
import { cmsStyles } from '@/components/admin/AdminStyles';
import DashboardTab from '@/components/admin/DashboardTab';
import ProjectsTab from '@/components/admin/ProjectsTab';
import ProjectEditorDrawer from '@/components/admin/ProjectEditorDrawer';
import BlogTab from '@/components/admin/BlogTab';
import VisualizationTab from '@/components/admin/VisualizationTab';
import PagesTab from '@/components/admin/PagesTab';
import InquiriesTab from '@/components/admin/InquiriesTab';
import SettingsTab from '@/components/admin/SettingsTab';
import StorageAndMediaTab from '@/components/admin/StorageAndMediaTab';
import SocialStudioTab from '@/components/admin/SocialStudioTab';

type AdminTab = 'dashboard' | 'projects' | 'blog' | 'social' | 'pages' | 'visualization' | 'inquiries' | 'storage' | 'settings';

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isClient, setIsClient] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [supabaseConnected, setSupabaseConnected] = useState(false);
  const [mediaCount, setMediaCount] = useState(0);

  const [projects, setProjects] = useState<Project[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(DEFAULT_BLOG_POSTS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [viz, setViz] = useState<VisualizationSettings>(DEFAULT_VISUALIZATION_SETTINGS);
  const [approach, setApproach] = useState<ApproachPageContent>(DEFAULT_APPROACH_CONTENT);
  const [contact, setContact] = useState<ContactPageContent>(DEFAULT_CONTACT_CONTENT);
  const [inquiries, setInquiries] = useState<InquirySubmission[]>(DEFAULT_INQUIRIES);

  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isNewProject, setIsNewProject] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [migrating, setMigrating] = useState(false);
  const [migrationSummary, setMigrationSummary] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const syncFromServer = useCallback(async () => {
    try {
      const res = await fetch('/api/cms');
      if (!res.ok) return;
      const data = await res.json();
      setSupabaseConnected(Boolean(data.supabaseConnected));
      setMediaCount(Number(data.mediaCount || 0));
      if (Array.isArray(data.projects) && data.projects.length > 0) setProjects(data.projects);
      if (Array.isArray(data.blogPosts)) setBlogPosts(data.blogPosts);
      if (data.settings) setSettings(data.settings);
      if (data.viz) setViz(data.viz);
      if (data.approach) setApproach(data.approach);
      if (data.contact) setContact(data.contact);
      if (Array.isArray(data.inquiries)) setInquiries(data.inquiries);
    } catch {
      // fallback to local cache
    }
  }, []);

  useEffect(() => {
    setIsClient(true);
    if (typeof window !== 'undefined') {
      if (sessionStorage.getItem('dovetail_admin_auth') === 'true') {
        setIsAuthenticated(true);
      }
      setProjects(getInitialProjects());
      setBlogPosts(getInitialBlogPosts());
      setSettings(loadCmsState('settings', DEFAULT_SITE_SETTINGS));
      setViz(loadCmsState('viz', DEFAULT_VISUALIZATION_SETTINGS));
      setApproach(loadCmsState('approach', DEFAULT_APPROACH_CONTENT));
      setContact(loadCmsState('contact', DEFAULT_CONTACT_CONTENT));
      setInquiries(loadCmsState('inquiries', DEFAULT_INQUIRIES));
      syncFromServer();
    }
  }, [syncFromServer]);

  const postCmsAction = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || json.success === false) {
      throw new Error(json.error || 'Database sync failed');
    }
    return json;
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const u = usernameInput.trim().toLowerCase();
    const p = passwordInput.trim();
    if ((u === 'admin' || u === 'dovetail') && (p === 'admin' || p === 'dovetail2026' || p === 'admin123')) {
      setIsAuthenticated(true);
      sessionStorage.setItem('dovetail_admin_auth', 'true');
      setLoginError('');
    } else {
      setLoginError('Invalid ID or Password. Try ID: admin | Password: admin');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('dovetail_admin_auth');
  };

  if (!isClient) return null;

  if (!isAuthenticated) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 24px' }}>
        <div style={{ width: '100%', maxWidth: '380px', padding: '40px', background: '#fff', border: '1px solid var(--line)', boxShadow: '0 8px 32px rgba(0,0,0,0.05)' }}>
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <img src="/logo.png" alt="Dovetail Architecture" style={{ height: '36px', margin: '0 auto 16px', display: 'block' }} />
            <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', letterSpacing: '0.16em', color: 'var(--muted)', textTransform: 'uppercase' }}>
              Studio Content Management Portal
            </span>
          </div>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={cmsStyles.label}>ADMIN ID / USERNAME</label>
              <input type="text" autoFocus value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)} placeholder="admin" style={cmsStyles.input} />
            </div>
            <div>
              <label style={cmsStyles.label}>PASSWORD</label>
              <input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="••••••••" style={cmsStyles.input} />
            </div>
            {loginError && <p style={{ color: '#d32f2f', margin: 0, fontSize: '10px', fontFamily: 'var(--mono)' }}>{loginError}</p>}
            <button type="submit" style={{ ...cmsStyles.btnPrimary, width: '100%', padding: '12px' }}>
              AUTHENTICATE & ENTER
            </button>
          </form>
        </div>
      </div>
    );
  }

  const unreadCount = inquiries.filter((i) => i.status === 'unread').length;

  const openNewProject = () => {
    setIsNewProject(true);
    setEditingProject({
      id: `proj-${Date.now()}`,
      slug: '',
      name: '',
      type: 'Architecture',
      category: 'Conservation',
      color: '#43A047',
      year: String(new Date().getFullYear()),
      location: 'Kangra, H.P.',
      lat: 32.1255,
      lng: 76.5323,
      alt: '1,300 m',
      lead: '',
      description: '',
      heroImage: '',
      images: [],
      published: true,
      publishStatus: 'published',
      featured: false,
    });
  };

  const handleSaveProject = async (saved: Project) => {
    const next = isNewProject ? [saved, ...projects] : projects.map((p) => (p.id === saved.id || p.slug === saved.slug ? saved : p));
    setProjects(next);
    saveCmsState('projects', next);
    setEditingProject(null);
    setIsNewProject(false);
    try {
      await postCmsAction({ action: 'save_project', project: saved });
      showToast(isNewProject ? 'Project created & synced to Supabase' : 'Project saved & synced');
    } catch (e: unknown) {
      showToast(`Saved locally (${e instanceof Error ? e.message : 'DB sync failed'})`);
    }
  };

  const handleDeleteProject = async (slug: string) => {
    const next = projects.filter((p) => p.slug !== slug);
    setProjects(next);
    saveCmsState('projects', next);
    setEditingProject(null);
    try {
      await postCmsAction({ action: 'delete_project', slug });
      showToast('Project deleted from Supabase');
    } catch {
      showToast('Project removed locally');
    }
  };

  const handleSaveBlog = async (post: BlogPost) => {
    const exists = blogPosts.some((b) => b.id === post.id || b.slug === post.slug);
    const next = exists ? blogPosts.map((b) => (b.id === post.id || b.slug === post.slug ? post : b)) : [post, ...blogPosts];
    setBlogPosts(next);
    saveCmsState('blogs', next);
    try {
      await postCmsAction({ action: 'save_blog', post });
      showToast('Journal post saved & synced');
    } catch {
      showToast('Journal post saved locally');
    }
  };

  const handleDeleteBlog = async (slug: string) => {
    const next = blogPosts.filter((b) => b.slug !== slug);
    setBlogPosts(next);
    saveCmsState('blogs', next);
    try {
      await postCmsAction({ action: 'delete_blog', slug });
      showToast('Journal post deleted');
    } catch {
      showToast('Removed locally');
    }
  };

  const handleSeedDatabase = async () => {
    setMigrationSummary(null);
    try {
      await postCmsAction({ action: 'seed_projects' });
      await syncFromServer();
      setMigrationSummary('Success: All 14 projects and journal posts synced to Supabase.');
      showToast('Canonical projects & journal seeded to Supabase');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Seed failed — ensure schema.sql is applied';
      setMigrationSummary(`Supabase Seed Error: ${msg}`);
      showToast(msg);
    }
  };

  const handleMigrateCloudinary = async (cleanLocal = false) => {
    setMigrating(true);
    setMigrationSummary(null);
    try {
      const res = await fetch('/api/cloudinary/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cleanLocal }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Migration failed');
      }
      if (Array.isArray(json.projects)) {
        setProjects(json.projects);
        saveCmsState('projects', json.projects);
      }
      setMigrationSummary(
        `Migration complete: ${json.uploadedCount} uploaded to Cloudinary, ${json.reusedCount} reused, ${json.failedCount} failed${
          json.cleanedFilesCount ? `, ${json.cleanedFilesCount} local files cleaned` : ''
        }.`
      );
      showToast(cleanLocal ? 'Uploaded to Cloudinary & cleaned local folder' : 'All materials uploaded to Cloudinary & linked in DB');
      await syncFromServer();
    } catch (e: unknown) {
      setMigrationSummary(`Error: ${e instanceof Error ? e.message : 'Migration failed'}`);
    } finally {
      setMigrating(false);
    }
  };

  const handleQuickUpdateProject = async (updated: Project) => {
    const next = projects.map((p) => (p.id === updated.id || p.slug === updated.slug ? updated : p));
    setProjects(next);
    saveCmsState('projects', next);
    try {
      await postCmsAction({ action: 'save_project', project: updated });
      showToast(`Updated "${updated.name}"`);
    } catch {
      showToast('Updated locally');
    }
  };

  const handleExportBackup = () => {
    const payload = { projects, blogPosts, settings, viz, approach, contact, inquiries, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dovetail-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON backup exported');
  };

  return (
    <div style={{ minHeight: '100vh', background: '#faf9f6', padding: '32px 24px 80px' }}>
      <div style={{ maxWidth: '1320px', margin: '0 auto' }}>
        {/* Top Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '16px', paddingBottom: '20px', borderBottom: '1px solid var(--line)', marginBottom: '24px' }}>
          <div>
            <span style={{ fontFamily: 'var(--mono)', fontSize: '9.5px', letterSpacing: '0.16em', color: 'var(--muted)', textTransform: 'uppercase' }}>
              STUDIO CONTENT MANAGEMENT SYSTEM · {supabaseConnected ? 'SUPABASE LIVE' : 'LOCAL MODE'}
            </span>
            <h1 style={{ fontFamily: 'var(--serif)', fontSize: '34px', fontWeight: 400, margin: '6px 0 0' }}>
              Dovetail Admin Portal
            </h1>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <a href="/" target="_blank" rel="noreferrer" style={{ ...cmsStyles.btnSecondary, textDecoration: 'none' }}>
              VIEW LIVE SITE ↗
            </a>
            <button type="button" onClick={handleLogout} style={cmsStyles.btnSecondary}>
              LOGOUT
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
          {(
            [
              ['dashboard', 'DASHBOARD & ANALYTICS'],
              ['projects', `PROJECTS (${projects.length})`],
              ['blog', `JOURNAL / BLOG (${blogPosts.length})`],
              ['social', 'SOCIAL & SEO STUDIO'],
              ['pages', 'PAGES (APPROACH & CONTACT)'],
              ['visualization', 'VISUALIZATION & MAP'],
              ['inquiries', `MESSAGES & INQUIRIES${unreadCount > 0 ? ` (${unreadCount})` : ''}`],
              ['storage', 'STORAGE & MEDIA'],
              ['settings', 'SETTINGS'],
            ] as [AdminTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              style={activeTab === key ? cmsStyles.btnPrimary : cmsStyles.btnSecondary}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === 'dashboard' && (
          <DashboardTab
            projects={projects}
            blogPosts={blogPosts}
            inquiries={inquiries}
            settings={settings}
            supabaseConnected={supabaseConnected}
            mediaCount={mediaCount}
            onEditProject={(p) => {
              setIsNewProject(false);
              setEditingProject(p);
            }}
            onNavigateTab={(t) => setActiveTab(t)}
            onSeedDatabase={handleSeedDatabase}
            onMigrateCloudinary={handleMigrateCloudinary}
            migrating={migrating}
            migrationSummary={migrationSummary}
          />
        )}

        {activeTab === 'projects' && (
          <ProjectsTab
            projects={projects}
            onNewProject={openNewProject}
            onEditProject={(p) => {
              setIsNewProject(false);
              setEditingProject(p);
            }}
            onQuickUpdate={handleQuickUpdateProject}
          />
        )}

        {activeTab === 'blog' && (
          <BlogTab posts={blogPosts} onSavePost={handleSaveBlog} onDeletePost={handleDeleteBlog} />
        )}

        {activeTab === 'social' && (
          <SocialStudioTab
            projects={projects}
            blogPosts={blogPosts}
            approach={approach}
            contact={contact}
            onNotify={(msg) => showToast(msg)}
            onProjectsUpdated={syncFromServer}
          />
        )}

        {activeTab === 'pages' && (
          <PagesTab
            approach={approach}
            contact={contact}
            onChangeApproach={setApproach}
            onChangeContact={setContact}
            onSaveApproach={async () => {
              saveCmsState('approach', approach);
              try {
                await postCmsAction({ action: 'save_config', id: 'approach', data: approach });
                showToast('Approach page saved & synced');
              } catch {
                showToast('Approach page saved locally');
              }
            }}
            onSaveContact={async () => {
              saveCmsState('contact', contact);
              try {
                await postCmsAction({ action: 'save_config', id: 'contact', data: contact });
                showToast('Contact page saved & synced');
              } catch {
                showToast('Contact page saved locally');
              }
            }}
          />
        )}

        {activeTab === 'visualization' && (
          <VisualizationTab
            viz={viz}
            onChange={setViz}
            onSave={async () => {
              saveCmsState('viz', viz);
              try {
                await postCmsAction({ action: 'save_config', id: 'viz', data: viz });
                showToast('Visualization settings saved & synced');
              } catch {
                showToast('Visualization saved locally');
              }
            }}
            onReset={async () => {
              setViz(DEFAULT_VISUALIZATION_SETTINGS);
              saveCmsState('viz', DEFAULT_VISUALIZATION_SETTINGS);
              try {
                await postCmsAction({ action: 'save_config', id: 'viz', data: DEFAULT_VISUALIZATION_SETTINGS });
              } catch {
                // ignore
              }
              showToast('Visualization reset to defaults');
            }}
          />
        )}

        {activeTab === 'inquiries' && (
          <InquiriesTab
            inquiries={inquiries}
            onNotify={(msg) => showToast(msg)}
            onUpdate={async (next) => {
              // Find changed inquiry to persist to Supabase
              const changed = next.find((n, idx) => {
                const prev = inquiries[idx];
                return prev && (prev.status !== n.status || prev.isImportant !== n.isImportant);
              });
              setInquiries(next);
              saveCmsState('inquiries', next);
              if (changed?.id) {
                try {
                  await postCmsAction({
                    action: 'update_inquiry',
                    id: changed.id,
                    status: changed.status,
                    isImportant: changed.isImportant,
                  });
                } catch {
                  // ignore
                }
              }
              showToast('Inquiries updated');
            }}
          />
        )}

        {activeTab === 'storage' && (
          <StorageAndMediaTab onNotify={(msg) => showToast(msg)} />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            settings={settings}
            supabaseConnected={supabaseConnected}
            onChange={setSettings}
            onSave={async () => {
              saveCmsState('settings', settings);
              try {
                await postCmsAction({ action: 'save_config', id: 'settings', data: settings });
                showToast('Studio settings saved & synced');
              } catch {
                showToast('Studio settings saved locally');
              }
            }}
            onExportBackup={handleExportBackup}
          />
        )}
      </div>

      {editingProject && (
        <ProjectEditorDrawer
          project={editingProject}
          isNew={isNewProject}
          onClose={() => setEditingProject(null)}
          onSave={handleSaveProject}
          onDelete={handleDeleteProject}
        />
      )}

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#1a1a1a',
            color: '#fff',
            padding: '12px 20px',
            fontFamily: 'var(--mono)',
            fontSize: '11px',
            letterSpacing: '0.08em',
            zIndex: 2000,
            boxShadow: '0 6px 24px rgba(0,0,0,0.18)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
