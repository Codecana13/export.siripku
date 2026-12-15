import { Upload, Search, Grid, List, Trash2, Edit, Image as ImageIcon, Film, X, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { v2 as cloudinary } from 'cloudinary';
import { unstable_cache } from 'next/cache';
import UploadZone from './UploadZone';

interface CloudinaryResource {
  public_id: string;
  secure_url: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  created_at: string;
  filename: string;
}

interface MediaItem {
  id: string;
  filename: string;
  size: string;
  dimensions: string;
  alt: string;
  type: string;
  url: string;
  date: string;
}

async function fetchMediaFromCloudinary(
  search: string,
  cursor: string | null,
): Promise<{ items: MediaItem[]; nextCursor: string | null }> {
  const defaults = { items: [] as MediaItem[], nextCursor: null as string | null };

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return defaults;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });

  try {
    const result = await cloudinary.api.resources({
      type: 'upload',
      max_results: 24,
      next_cursor: cursor || undefined,
    });

    const resources = result.resources as CloudinaryResource[];
    const nextCursor = (result as { next_cursor?: string }).next_cursor ?? null;

    const clean = search.toLowerCase().trim();

    const items = resources
      .filter((r) => {
        if (!clean) return true;
        return r.filename.toLowerCase().includes(clean);
      })
      .map((r): MediaItem => ({
        id: r.public_id,
        filename: r.filename || r.public_id.split('/').pop() || 'unknown',
        size: (r.bytes / 1024).toFixed(1) + ' KB',
        dimensions: r.width + '×' + r.height,
        alt: r.filename || r.public_id,
        type: 'image',
        url: r.secure_url,
        date: new Date(r.created_at).toLocaleDateString('id-ID'),
      }));

    return { items, nextCursor };
  } catch {
    return defaults;
  }
}

const getMediaCache = unstable_cache(
  async (search: string, cursor: string | null) => {
    return fetchMediaFromCloudinary(search, cursor);
  },
  ['admin-media'],
  { revalidate: 60 * 5 },
);

export default async function MediaLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const searchParamsResolved = await searchParams;
  const search = (searchParamsResolved.search as string) || '';
  const view = (searchParamsResolved.view as 'grid' | 'list') || 'grid';
  const cursor = (searchParamsResolved.cursor as string) || null;

  const { items, nextCursor } = await getMediaCache(search, cursor);

  return (
    <div className="space-y-6 admin-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--admin-text)' }}>Media Library</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>Upload and manage images with auto WebP conversion.</p>
        </div>
        <UploadZone />
      </div>

      {/* Filter Bar */}
      <form action="" method="GET" className="flex items-center gap-3">
        <input type="hidden" name="view" defaultValue={view} />
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--admin-text-muted)' }} />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search media..."
            className="admin-input pl-10"
          />
        </div>
        <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid var(--admin-border)' }}>
          <a
            href={`?search=${encodeURIComponent(search)}&view=grid`}
            className={`p-2 ${view === 'grid' ? 'bg-cyan-500/20 text-cyan-400' : ''}`}
          >
            <Grid className="w-4 h-4" />
          </a>
          <a
            href={`?search=${encodeURIComponent(search)}&view=list`}
            className={`p-2 ${view === 'list' ? 'bg-cyan-500/20 text-cyan-400' : ''}`}
          >
            <List className="w-4 h-4" />
          </a>
        </div>
      </form>

      {/* Media Display */}
      {items.length === 0 ? (
        <div className="text-center py-12" style={{ color: 'var(--admin-text-muted)' }}>
          <p>Belum ada media di Cloudinary.</p>
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {items.map((item) => (
            <div key={item.id} className="admin-card overflow-hidden cursor-pointer group relative">
              <img
                src={item.url}
                alt={item.alt}
                className="w-full h-48 object-cover"
                loading="lazy"
                decoding="async"
              />
              <div className="p-3">
                <p className="text-xs font-medium truncate" style={{ color: 'var(--admin-text)' }}>{item.filename}</p>
                <p className="text-[10px] mt-0.5" style={{ color: 'var(--admin-text-muted)' }}>{item.size} • {item.dimensions}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="admin-card overflow-hidden">
          <table className="admin-table">
            <thead>
              <tr>
                <th>File</th>
                <th>Alt Text</th>
                <th>Size</th>
                <th>Dimensions</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <img
                        src={item.url}
                        alt={item.alt}
                        className="w-10 h-10 object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="text-sm" style={{ color: 'var(--admin-text)' }}>{item.filename}</span>
                    </div>
                  </td>
                  <td className="text-xs">{item.alt}</td>
                  <td className="text-xs">{item.size}</td>
                  <td className="text-xs">{item.dimensions}</td>
                  <td className="text-xs">{item.date}</td>
                  <td></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {items.length > 0 && (
        <div className="flex items-center justify-between px-4 py-4">
          {cursor ? (
            <a
              href={`?search=${encodeURIComponent(search)}&view=${view}&cursor=${encodeURIComponent(cursor)}`}
              className="admin-btn admin-btn-secondary text-xs py-2"
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Sebelumnya
            </a>
          ) : (
            <div className="admin-btn admin-btn-secondary text-xs py-2 opacity-50 cursor-not-allowed">
              Sebelumnya
            </div>
          )}
          <span className="text-xs text-muted-foreground">Menampilkan {items.length} item per halaman</span>
          {nextCursor ? (
            <a
              href={`?search=${encodeURIComponent(search)}&view=${view}&cursor=${encodeURIComponent(nextCursor)}`}
              className="admin-btn admin-btn-primary text-xs py-2"
            >
              Selanjutnya <ChevronRight className="w-4 h-4 ml-1" />
            </a>
          ) : (
            <div className="admin-btn admin-btn-primary text-xs py-2 opacity-50 cursor-not-allowed">
              Selanjutnya
            </div>
          )}
        </div>
      )}
    </div>
  );
}
