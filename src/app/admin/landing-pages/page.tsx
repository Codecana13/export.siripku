import Link from 'next/link';
import { Eye } from 'lucide-react';
import { SPECIES_SLUGS } from '@/lib/seo/constants';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export default async function LandingPagesPage() {
  const supabase = await createServerSupabaseClient();

  const speciesData = await Promise.all(
    SPECIES_SLUGS.map(async (slug) => {
      const fishName = slug.replace('-exporter', '').toUpperCase();
      const { count } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .ilike('title', `%${slug.replace('-exporter', '')}%`);

      return {
        slug,
        name: `${fishName} Exporter`,
        fish: fishName,
        articlesCount: count ?? 0,
        image: slug.includes('guppy') ? '🐠' : slug.includes('discus') ? '🐟' : slug.includes('betta') ? '🐡' : slug.includes('corydoras') ? '🐠' : slug.includes('pleco') ? '🐟' : '🐡',
      };
    })
  );

  return (
    <div className="space-y-6 admin-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--admin-text)' }}>Landing Pages</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
            Manage species routes and their linked articles. These routes currently redirect to / (Real Data).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {speciesData.map((cat) => (
          <div key={cat.slug} className="admin-card p-5 group flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-teal-500/20 flex items-center justify-center text-2xl">
                    {cat.image}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--admin-text)' }}>{cat.name}</h3>
                    <p className="text-xs" style={{ color: 'var(--admin-text-muted)' }}>/species/{cat.slug}</p>
                  </div>
                </div>
                <span
                  className="status-badge"
                  style={{
                    background: 'var(--admin-input-bg)',
                    color: 'var(--admin-text-muted)',
                    border: '1px solid var(--admin-border)',
                  }}
                >
                  Redirects to /
                </span>
              </div>

              <div className="flex items-center gap-4 mb-4">
                <div>
                  <p className="text-[10px] mb-1" style={{ color: 'var(--admin-text-muted)' }}>
                    Articles
                  </p>
                  <span className="text-xs font-semibold text-cyan-400">
                    {cat.articlesCount} linked
                  </span>
                </div>
                <div>
                  <p className="text-[10px] mb-1" style={{ color: 'var(--admin-text-muted)' }}>
                    Route
                  </p>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: 'var(--admin-text)' }}
                  >
                    /species/{cat.slug}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-white/5">
              <Link href={`/species/${cat.slug}`} target="_blank" className="admin-btn admin-btn-secondary text-xs py-2 flex-1 justify-center flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" /> Open Species Route
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
