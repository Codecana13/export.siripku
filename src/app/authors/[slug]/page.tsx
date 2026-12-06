import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { User, Briefcase, ExternalLink, ArrowLeft } from 'lucide-react';
import {
  AUTHOR_PROFILES,
  getAllAuthorProfiles,
  isRealHttpUrl,
} from '@/lib/blog/authors';
import { absoluteUrl, getSiteUrl } from '@/lib/site';

export async function generateStaticParams() {
  return getAllAuthorProfiles().map((author) => ({ slug: author.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const author = AUTHOR_PROFILES[slug];
  if (!author) {
    return { title: 'Author Not Found' };
  }

  const canonicalUrl = absoluteUrl(`/authors/${author.slug}`);
  const title = `${author.name} — Author Profile | Siripku Export`;
  const description = `${author.name} (${author.role}) — ${author.experience}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: 'profile',
      ...(author.photoUrl ? { images: [{ url: author.photoUrl, alt: author.photoAlt }] } : {}),
    },
  };
}

export default async function AuthorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const author = AUTHOR_PROFILES[slug];
  if (!author) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const profileUrl = absoluteUrl(`/authors/${author.slug}`);
  const realSameAs = author.socialLinks
    .map((link) => link.url)
    .filter((url) => isRealHttpUrl(url));

  const personLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${profileUrl}#person`,
        name: author.name,
        jobTitle: author.role,
        description: author.experience,
        url: profileUrl,
        ...(author.photoUrl ? { image: author.photoUrl } : {}),
        worksFor: {
          '@type': 'Organization',
          '@id': `${siteUrl}/#organization`,
          name: 'Siripku Export',
          url: siteUrl,
        },
        ...(realSameAs.length > 0 ? { sameAs: realSameAs } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: absoluteUrl('/blog') },
          { '@type': 'ListItem', position: 3, name: author.name, item: profileUrl },
        ],
      },
    ],
  };

  return (
    <main className="min-h-screen bg-[#0b1120] text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }}
      />
      <Navbar />

      <div className="pt-28 pb-20 px-4">
        <div className="max-w-3xl mx-auto">
          <nav className="flex items-center gap-2 text-sm text-slate-500 mb-8">
            <Link href="/" className="hover:text-cyan-400 transition-colors">Home</Link>
            <span>/</span>
            <Link href="/blog" className="hover:text-cyan-400 transition-colors">Blog</Link>
            <span>/</span>
            <span className="text-slate-400 truncate">{author.name}</span>
          </nav>

          <div className="glass-card rounded-3xl p-8 md:p-10">
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              <div className="shrink-0">
                {author.photoUrl ? (
                  <img
                    src={author.photoUrl}
                    alt={author.photoAlt}
                    width={128}
                    height={128}
                    className="w-32 h-32 rounded-2xl object-cover border border-cyan-500/30"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-2xl border border-dashed border-cyan-500/40 bg-slate-950/70 flex flex-col items-center justify-center text-center p-3">
                    <User className="w-8 h-8 text-cyan-400 mb-2" />
                    <span className="text-xs text-slate-400">[ISI MANUAL: Foto Asli Penulis]</span>
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 mb-3">
                  Author Profile
                </span>
                <h1 className="text-3xl font-bold text-white mb-2">{author.name}</h1>
                <p className="text-base text-cyan-300 font-medium">{author.role}</p>
              </div>
            </div>

            <div className="mt-8 space-y-6 border-t border-slate-800 pt-6">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-cyan-400" />
                  Ornamental Fish Export Experience
                </h2>
                <p className="text-slate-200 leading-relaxed">{author.experience}</p>
              </div>

              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Bio
                </h2>
                <p className="text-slate-300 leading-relaxed">{author.bio}</p>
              </div>

              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Social & Official Links
                </h2>
                <ul className="space-y-2">
                  {author.socialLinks.map((link) => (
                    <li key={link.label} className="text-sm">
                      <span className="font-medium text-slate-300 mr-2">{link.label}:</span>
                      {isRealHttpUrl(link.url) ? (
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 transition-colors"
                        >
                          {link.url}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-amber-300/90">{link.url}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Blog
            </Link>
          </div>
        </div>
      </div>

      <Footer />
      <WhatsAppButton />
    </main>
  );
}
