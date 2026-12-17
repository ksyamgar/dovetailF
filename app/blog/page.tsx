import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getAllBlogPosts, getPageSeo } from '@/lib/data/site';
import { ResilientImg } from '@/components/ui/ResilientImg';

export const revalidate = 30;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo('blog');
  return {
    title: seo?.metaTitle || 'Journal & Field Notes — Dovetail Architecture',
    description:
      seo?.metaDescription ||
      'Architectural essays, Himalayan field documentation, and research publications.',
    keywords: seo?.keywords ? seo.keywords.split(',').map((k) => k.trim()) : undefined,
  };
}

export default async function BlogPage() {
  const posts = await getAllBlogPosts();

  return (
    <div style={{ maxWidth: '1440px', margin: '100px auto 80px', padding: '0 48px' }}>
      <header style={{ borderBottom: '1px solid var(--line)', paddingBottom: '48px', marginBottom: '48px' }}>
        <span style={{ fontFamily: 'var(--mono)', fontSize: '11px', letterSpacing: '0.16em', color: 'var(--muted)' }}>
          FIELD NOTES &amp; DISCOURSE
        </span>
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(44px, 6vw, 76px)', fontWeight: 400, lineHeight: 1.02, margin: '16px 0 20px' }}>
          Studio Journal
        </h1>
        <p style={{ fontSize: '15px', lineHeight: 1.8, color: '#444', maxWidth: '640px' }}>
          Research notes, conservation documentation, and monographs from across Himachal Pradesh, Ladakh, and the Western Himalayas.
        </p>
      </header>

      {posts.length === 0 ? (
        <p style={{ fontFamily: 'var(--mono)', fontSize: '12px', color: 'var(--muted)' }}>
          No journal entries published yet.
        </p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '36px' }}>
          {posts.map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                border: '1px solid var(--line)',
                background: '#fff',
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              {post.coverImage && (
                <div style={{ width: '100%', aspectRatio: '16 / 10', overflow: 'hidden', borderBottom: '1px solid var(--line)', background: '#eae8e1' }}>
                  <ResilientImg
                    src={post.coverImage}
                    fallbacks={(post.contentBlocks || []).map((b) => b.mediaUrl)}
                    alt={post.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
              )}
              <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                <div style={{ fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '0.12em', color: 'var(--muted)', textTransform: 'uppercase' }}>
                  {post.category} · {post.readTime || '4 min read'}
                </div>
                <h2 style={{ fontFamily: 'var(--serif)', fontSize: '26px', fontWeight: 400, lineHeight: 1.2, margin: 0 }}>
                  {post.title}
                </h2>
                <p style={{ fontSize: '13.5px', lineHeight: 1.7, color: '#444', margin: '4px 0 12px', flex: 1 }}>
                  {post.excerpt}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--mono)', fontSize: '10px', color: 'var(--muted)', borderTop: '1px solid var(--line)', paddingTop: '12px' }}>
                  <span>{post.author}</span>
                  <span>{new Date(post.publishedAt).toLocaleDateString()} &rarr;</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
