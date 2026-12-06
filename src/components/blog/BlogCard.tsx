import Link from 'next/link';
import { ArrowUpRight, Calendar } from 'lucide-react';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary-url';
import type { BlogListItem } from '@/lib/blog/catalog';

function formatDate(date: string | null) {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date));
}

function getExcerpt(metaDescription: string | null) {
  const content = metaDescription || '';
  return content.length > 155 ? `${content.slice(0, 152).trimEnd()}…` : content;
}

interface BlogCardProps {
  article: BlogListItem;
  variant?: 'card' | 'featured';
  priority?: boolean;
}

export default function BlogCard({
  article,
  variant = 'card',
  priority = false,
}: BlogCardProps) {
  const imageUrl = optimizeCloudinaryUrl(
    article.og_image,
    variant === 'featured' ? 1200 : 800
  );

  const displayDate = article.published_at || article.created_at;

  if (variant === 'featured') {
    return (
      <article>
        <Link href={`/blog/${article.slug}`} className="blog-featured group">
          <div className="blog-featured-media">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={article.title}
                width={1200}
                height={675}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                className="blog-image"
              />
            ) : (
              <div className="blog-image-placeholder" />
            )}
          </div>
          <div className="blog-featured-copy">
            <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
              <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5">
                Featured guide
              </span>
              <span>{article.category || 'Export guide'}</span>
            </div>
            <h2 className="mt-6 text-balance text-3xl font-semibold tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">
              {article.title}
            </h2>
            <p className="mt-5 max-w-xl text-pretty leading-7 text-slate-400">
              {getExcerpt(article.meta_description)}
            </p>
            <div className="mt-8 flex items-center justify-between gap-4 text-sm text-slate-400">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-cyan-400" />
                {formatDate(displayDate)}
              </span>
              <span className="inline-flex items-center gap-2 font-medium text-cyan-300 transition-transform duration-300 group-hover:translate-x-1">
                Read guide <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article>
      <Link href={`/blog/${article.slug}`} className="blog-card group">
        <div className="blog-card-media">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={article.title}
              width={800}
              height={450}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              className="blog-image"
            />
          ) : (
            <div className="blog-image-placeholder" />
          )}
        </div>
        <div className="pt-5">
          <div className="flex items-center justify-between gap-3 text-xs font-medium text-cyan-300">
            <span className="truncate uppercase tracking-[0.14em]">
              {article.category || 'Export guide'}
            </span>
            <span className="shrink-0 text-slate-500">
              {formatDate(displayDate)}
            </span>
          </div>
          <h3 className="mt-3 text-xl font-semibold leading-snug tracking-[-0.025em] text-slate-100 transition-colors group-hover:text-cyan-200">
            {article.title}
          </h3>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-400">
            {getExcerpt(article.meta_description)}
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-cyan-300">
            Read article{' '}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </span>
        </div>
      </Link>
    </article>
  );
}
