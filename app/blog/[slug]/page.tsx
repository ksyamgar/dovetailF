import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAllBlogPosts, getBlogPostBySlug } from '@/lib/data/site';
import { ContentBlocksRenderer } from '@/components/projects/ContentBlocksRenderer';
import { PdfDocumentViewer } from '@/components/ui/PdfDocumentViewer';
import { ResilientImg } from '@/components/ui/ResilientImg';

export const revalidate = 30;

interface BlogDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const posts = await getAllBlogPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: BlogDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) return { title: 'Article Not Found' };

  const title = post.seo?.metaTitle || `${post.title} — Dovetail Journal`;
  const description = post.seo?.metaDescription || post.excerpt;
  const shareImage =
    post.seo?.autoThumbnail === false && post.seo?.ogImage
      ? post.seo.ogImage
      : post.coverImage;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: shareImage ? [shareImage] : undefined,
    },
  };
}

export default async function BlogDetailPage({ params }: BlogDetailPageProps) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  return (
    <article style={{ maxWidth: '1080px', margin: '100px auto 80px', padding: '0 32px' }}>
      <nav style={{ marginBottom: '28px' }}>
        <Link href="/blog" style={{ fontFamily: 'var(--mono)', fontSize: '11px', letterSpacing: '0.14em', color: 'var(--muted)', textDecoration: 'none' }}>
          &larr; BACK TO JOURNAL
        </Link>
      </nav>

      <header style={{ borderBottom: '1px solid var(--line)', paddingBottom: '32px', marginBottom: '36px' }}>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '10.5px', letterSpacing: '0.14em', color: 'var(--muted)', textTransform: 'uppercase', marginBottom: '12px' }}>
          {post.category} · {post.readTime || '4 min read'} · {new Date(post.publishedAt).toLocaleDateString()}
        </div>
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 'clamp(36px, 5vw, 62px)', fontWeight: 400, lineHeight: 1.08, margin: '0 0 16px' }}>
          {post.title}
        </h1>
        <p style={{ fontSize: '17px', lineHeight: 1.7, color: '#444', margin: '0 0 12px' }}>
          {post.excerpt}
        </p>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '11px', color: 'var(--muted)' }}>
          BY {post.author.toUpperCase()}
        </div>
      </header>

      {post.coverImage && (
        <div style={{ marginBottom: '40px', border: '1px solid var(--line)', background: '#eae8e1' }}>
          <ResilientImg
            src={post.coverImage}
            fallbacks={(post.contentBlocks || []).map((b) => b.mediaUrl)}
            alt={post.title}
            style={{ width: '100%', maxHeight: '560px', objectFit: 'cover', display: 'block' }}
          />
        </div>
      )}

      <ContentBlocksRenderer blocks={post.contentBlocks} />

      {post.pdf?.url && (
        <PdfDocumentViewer pdf={post.pdf} fallbackTitle={`${post.title} — Field Document (PDF)`} />
      )}
    </article>
  );
}
