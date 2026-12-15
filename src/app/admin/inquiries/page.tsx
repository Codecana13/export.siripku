import { MessageSquare, Search, Mail, Phone, Globe } from 'lucide-react';
import { createServerSupabaseClient } from '@/lib/supabase/server';

interface InquiryRow {
  id: string;
  name: string;
  email: string;
  company: string;
  country: string;
  phone: string;
  fish_interest: string;
  message: string;
  source_page: string;
  status: string;
  created_at: string;
}

async function fetchInquiries(search: string, statusFilter: string) {
  const defaults: InquiryRow[] = [];

  let supabase;
  try {
    supabase = await createServerSupabaseClient();
  } catch {
    return defaults;
  }

  let query = supabase
    .from('inquiries')
    .select('id, name, email, company, country, phone, fish_interest, message, source_page, status, created_at')
    .order('created_at', { ascending: false });

  if (statusFilter && statusFilter !== 'all') {
    query = query.eq('status', statusFilter);
  }

  const { data, error } = await query;

  if (error || !data) return defaults;

  let filtered = data;
  if (search) {
    const clean = search.toLowerCase().trim();
    filtered = data.filter(inq =>
      inq.name.toLowerCase().includes(clean) ||
      inq.company.toLowerCase().includes(clean)
    );
  }

  return filtered;
}

const statusStyles: Record<string, string> = {
  new: 'bg-blue-500/12 text-blue-400 border-blue-500/20',
  contacted: 'bg-amber-500/12 text-amber-400 border-amber-500/20',
  qualified: 'bg-emerald-500/12 text-emerald-400 border-emerald-500/20',
  closed: 'bg-slate-500/12 text-slate-400 border-slate-500/20',
};

function getStatusClass(status: string): string {
  return statusStyles[status] ?? 'text-slate-400';
}

export default async function InquiriesPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const searchParamsResolved = await searchParams;
  const search = (searchParamsResolved.search as string) || '';
  const statusFilter = (searchParamsResolved.status as string) || 'all';

  const inquiries = await fetchInquiries(search, statusFilter);

  const counts = {
    new: inquiries.filter(i => i.status === 'new').length,
    contacted: inquiries.filter(i => i.status === 'contacted').length,
    qualified: inquiries.filter(i => i.status === 'qualified').length,
    closed: inquiries.filter(i => i.status === 'closed').length,
  };

  const first = inquiries.length > 0 ? inquiries[0] : null;
  const waUrl = first ? 'https://wa.me/' + first.phone.replace(/[^0-9]/g, '') : '#';
  const mailtoUrl = first ? 'mailto:' + first.email : '#';

  return (
    <div className="space-y-6 admin-fade-in">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--admin-text)' }}>Inquiries</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>Manage buyer inquiries from your export website.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'New', value: counts.new, color: 'text-blue-400' },
          { label: 'Contacted', value: counts.contacted, color: 'text-amber-400' },
          { label: 'Qualified', value: counts.qualified, color: 'text-emerald-400' },
          { label: 'Closed', value: counts.closed, color: 'text-slate-400' },
        ].map((s, i) => (
          <div key={i} className="admin-card p-4">
            <p className="text-xs" style={{ color: 'var(--admin-text-muted)' }}>{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filter */}
      <form action="" method="GET" className="flex flex-col sm:flex-row gap-3">
        <input type="hidden" name="status" defaultValue={statusFilter} />
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--admin-text-muted)' }} />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search by name or company..."
            className="admin-input pl-10"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'new', 'contacted', 'qualified', 'closed'].map(s => (
            <a
              key={s}
              href={`?search=${encodeURIComponent(search)}&status=${s}`}
              className={`px-3 py-2 rounded-lg text-xs font-medium capitalize transition-all ${statusFilter === s ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'hover:bg-white/5 border border-transparent'}`}
              style={statusFilter !== s ? { color: 'var(--admin-text-muted)' } : undefined}
            >
              {s}
            </a>
          ))}
        </div>
      </form>

      {/* Inquiry List + Detail */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 admin-card overflow-hidden">
          <table className="admin-table">
            <thead><tr><th>Contact</th><th className="hidden md:table-cell">Country</th><th>Fish Interest</th><th>Status</th><th className="hidden lg:table-cell">Date</th></tr></thead>
            <tbody>
              {inquiries.map(inq => (
                <tr key={inq.id} className="cursor-pointer hover:bg-white/5 transition-colors">
                  <td>
                    <p className="text-sm font-medium" style={{ color: 'var(--admin-text)' }}>{inq.name}</p>
                    <p className="text-xs" style={{ color: 'var(--admin-text-muted)' }}>{inq.company}</p>
                  </td>
                  <td className="hidden md:table-cell text-sm">{inq.country}</td>
                  <td className="text-xs">{inq.fish_interest}</td>
                  <td><span className={`status-badge border ${getStatusClass(inq.status)}`}>{inq.status}</span></td>
                  <td className="hidden lg:table-cell text-xs" style={{ color: 'var(--admin-text-muted)' }}>{new Date(inq.created_at).toLocaleDateString('id-ID')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Detail Panel */}
        <div className="admin-card p-6">
          {first ? (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>{first.name}</h3>
              <p className="text-sm" style={{ color: 'var(--admin-text-muted)' }}>{first.company}</p>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="w-4 h-4 text-cyan-400" />
                  <span style={{ color: 'var(--admin-text-secondary)' }}>{first.email}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="w-4 h-4 text-cyan-400" />
                  <span style={{ color: 'var(--admin-text-secondary)' }}>{first.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Globe className="w-4 h-4 text-cyan-400" />
                  <span style={{ color: 'var(--admin-text-secondary)' }}>{first.country}</span>
                </div>
              </div>
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: 'var(--admin-text-muted)' }}>Message</p>
                <p className="text-sm p-3 rounded-xl" style={{ background: 'var(--admin-input-bg)', color: 'var(--admin-text-secondary)' }}>
                  {first.message}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: 'var(--admin-text-muted)' }}>Source</p>
                <p className="text-xs text-cyan-400">{first.source_page}</p>
              </div>
              <div className="flex gap-2 pt-2">
                <a href={waUrl} target="_blank" className="admin-btn admin-btn-primary text-xs py-2 flex-1 justify-center">
                  WhatsApp
                </a>
                <a href={mailtoUrl} className="admin-btn admin-btn-secondary text-xs py-2 flex-1 justify-center">
                  Email
                </a>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <MessageSquare className="w-10 h-10 mx-auto mb-3 text-cyan-500/30" />
              <p className="text-sm" style={{ color: 'var(--admin-text-muted)' }}>Tidak ada inquiry.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
