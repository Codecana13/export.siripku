import Link from 'next/link';
import { User, Briefcase, ExternalLink, ArrowRight } from 'lucide-react';
import { isRealHttpUrl, type AuthorProfile } from '@/lib/blog/authors';

interface AuthorBoxProps {
  author: AuthorProfile;
}

export default function AuthorBox({ author }: AuthorBoxProps) {
  const validSocials = author.socialLinks.filter((link) => isRealHttpUrl(link.url));

  return (
    <section
      aria-label="About the author"
      className="mt-10 rounded-2xl border border-cyan-500/20 bg-slate-900/60 p-6 sm:p-7"
    >
      <div className="flex flex-col sm:flex-row gap-5 items-start">
        <div className="shrink-0">
          {author.photoUrl ? (
            <img
              src={author.photoUrl}
              alt={author.photoAlt}
              width={80}
              height={80}
              className="w-20 h-20 rounded-2xl object-cover border border-cyan-500/30"
            />
          ) : (
            <div
              className="w-20 h-20 rounded-2xl border border-dashed border-cyan-500/40 bg-slate-950/70 flex flex-col items-center justify-center text-center p-2"
              aria-label="Foto penulis belum diisi"
            >
              <User className="w-6 h-6 text-cyan-400 mb-1" />
              <span className="text-[10px] leading-tight text-slate-400">[ISI MANUAL: Foto]</span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-400">
              Written by
            </span>
            <Link
              href={`/authors/${author.slug}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors"
            >
              Author profile <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <h2 className="text-lg font-bold text-white">
            <Link href={`/authors/${author.slug}`} className="hover:text-cyan-300 transition-colors">
              {author.name}
            </Link>
          </h2>
          <p className="text-sm text-cyan-300/90 font-medium">{author.role}</p>

          <div className="mt-3 flex items-start gap-2 text-sm text-slate-300">
            <Briefcase className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <span>{author.experience}</span>
          </div>

          <p className="mt-2 text-sm text-slate-400 leading-relaxed">{author.bio}</p>

          {validSocials.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {validSocials.map((link) => (
                <a
                  key={link.label}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 hover:text-cyan-300 border border-slate-700/80 rounded-lg px-2.5 py-1 transition-colors"
                >
                  {link.label}
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
