'use client';

import React, { useState, useEffect, useTransition } from 'react';
import {
  BarChart3, TrendingUp, Globe, Search, AlertTriangle, CheckCircle2,
  RefreshCw, Download, Monitor, Smartphone, Tablet, ExternalLink
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis,
  Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend
} from 'recharts';

interface Props {
  isConnected: boolean;
  propertyUrl: string;
  googleEmail: string;
  initialRange: string;
}

// Mapping ISO alpha-3 ke emoji bendera & nama negara
const COUNTRY_NAMES: Record<string, { name: string; flag: string }> = {
  idn: { name: 'Indonesia', flag: '🇮🇩' },
  usa: { name: 'United States', flag: '🇺🇸' },
  jpn: { name: 'Japan', flag: '🇯🇵' },
  deu: { name: 'Germany', flag: '🇩🇪' },
  gbr: { name: 'United Kingdom', flag: '🇬🇧' },
  sgp: { name: 'Singapore', flag: '🇸🇬' },
  mys: { name: 'Malaysia', flag: '🇲🇾' },
  aus: { name: 'Australia', flag: '🇦🇺' },
  chn: { name: 'China', flag: '🇨🇳' },
  tur: { name: 'Turkey', flag: '🇹🇷' },
  fra: { name: 'France', flag: '🇫🇷' },
  kor: { name: 'South Korea', flag: '🇰🇷' },
};

function formatCountry(code: string) {
  const lower = code.toLowerCase();
  const found = COUNTRY_NAMES[lower];
  if (found) return `${found.flag} ${found.name}`;
  return code.toUpperCase();
}

export default function AnalyticsDashboardClient({
  isConnected,
  propertyUrl,
  googleEmail,
  initialRange,
}: Props) {
  const [range, setRange] = useState(initialRange);
  const [isPending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Data state
  const [overview, setOverview] = useState({ clicks: 0, impressions: 0, ctr: 0, position: 0 });
  const [dateRows, setDateRows] = useState<any[]>([]);
  const [countryRows, setCountryRows] = useState<any[]>([]);
  const [pageRows, setPageRows] = useState<any[]>([]);
  const [queryRows, setQueryRows] = useState<any[]>([]);
  const [deviceRows, setDeviceRows] = useState<any[]>([]);

  // Filter & drilldown
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchPage, setSearchPage] = useState('');

  // Hitung startDate dan endDate berdasarkan range (GSC delay 3 hari)
  const getDates = (r: string) => {
    const end = new Date();
    end.setDate(end.getDate() - 3); // GSC data delay 3 days
    const start = new Date(end);
    if (r === '7d') start.setDate(start.getDate() - 7);
    else if (r === '28d') start.setDate(start.getDate() - 28);
    else if (r === '3m') start.setMonth(start.getMonth() - 3);
    else if (r === '6m') start.setMonth(start.getMonth() - 6);
    else start.setDate(start.getDate() - 28);

    return {
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0],
    };
  };

  const [gaPages, setGaPages] = useState<any[]>([]);
  const [gaCountries, setGaCountries] = useState<any[]>([]);
  const [gaLoading, setGaLoading] = useState(false);

  // Fetch GA4 data
  useEffect(() => {
    if (!isConnected) return;
    setGaLoading(true);
    fetch('/api/admin/ga4/data?type=pages')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.report?.rows) {
          setGaPages(data.report.rows);
        }
      })
      .catch(err => console.error('Error fetching GA4 pages:', err));

    fetch('/api/admin/ga4/data?type=countries')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.report?.rows) {
          setGaCountries(data.report.rows);
        }
      })
      .catch(err => console.error('Error fetching GA4 countries:', err))
      .finally(() => setGaLoading(false));
  }, [isConnected]);

  const fetchData = async () => {
    if (!isConnected) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    const { startDate, endDate } = getDates(range);

    try {
      const queryParams = new URLSearchParams({ startDate, endDate });
      if (selectedCountry) queryParams.set('country', selectedCountry);

      // Fetch Overview & Date
      const [resOverview, resDate, resCountry, resPage, resQuery, resDevice] = await Promise.all([
        fetch(`/api/admin/gsc/data?type=overview&${queryParams}`),
        fetch(`/api/admin/gsc/data?type=date&${queryParams}`),
        fetch(`/api/admin/gsc/data?type=country&${queryParams}`),
        fetch(`/api/admin/gsc/data?type=page&${queryParams}`),
        fetch(`/api/admin/gsc/data?type=query&${queryParams}`),
        fetch(`/api/admin/gsc/data?type=device&${queryParams}`),
      ]);

      if (!resOverview.ok || !resDate.ok) {
        const errJson = await resOverview.json().catch(() => ({}));
        if (errJson.error === 'GSC_RECONNECT_REQUIRED' || errJson.error === 'GSC_NOT_CONNECTED') {
          setErrorMsg('Token GSC kedaluwarsa atau belum terhubung. Silakan hubungkan ulang.');
        } else {
          setErrorMsg('Gagal mengambil data dari Google Search Console.');
        }
        setLoading(false);
        return;
      }

      const dataOverview = await resOverview.json();
      const dataDate = await resDate.json();
      const dataCountry = await resCountry.json();
      const dataPage = await resPage.json();
      const dataQuery = await resQuery.json();
      const dataDevice = await resDevice.json();

      setOverview(dataOverview.totals || { clicks: 0, impressions: 0, ctr: 0, position: 0 });
      setDateRows((dataDate.rows || []).map((r: any) => ({
        date: r.keys[0],
        clicks: r.clicks,
        impressions: r.impressions,
      })));
      setCountryRows(dataCountry.rows || []);
      setPageRows(dataPage.rows || []);
      setQueryRows(dataQuery.rows || []);
      setDeviceRows(dataDevice.rows || []);
    } catch (err) {
      console.error('Fetch analytics error:', err);
      setErrorMsg('Terjadi kesalahan koneksi saat mengambil data analitik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [range, selectedCountry, isConnected]);

  // Export CSV Helper
  const exportCSV = (filename: string, rows: any[], headers: string[]) => {
    let csvContent = 'data:text/csv;charset=utf-8,' + headers.join(',') + '\n';
    rows.forEach((row) => {
      csvContent += headers.map((h) => JSON.stringify(row[h] || '')).join(',') + '\n';
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredPages = pageRows.filter((p: any) =>
    (p.keys[0] || '').toLowerCase().includes(searchPage.toLowerCase())
  );
  const filteredQueries = queryRows.filter((q: any) =>
    (q.keys[0] || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 admin-fade-in">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--admin-text)' }}>
            <BarChart3 className="w-7 h-7 text-emerald-400" />
            Google Search Console & Traffic Analytics
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
            Properti aktif: <span className="font-semibold text-emerald-400">{propertyUrl}</span> {googleEmail ? `(${googleEmail})` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Range Picker */}
          <div className="flex items-center rounded-lg p-1 border border-white/10" style={{ background: 'var(--admin-input-bg)' }}>
            {[
              { id: '7d', label: '7 Hari' },
              { id: '28d', label: '28 Hari' },
              { id: '3m', label: '3 Bulan' },
              { id: '6m', label: '6 Bulan' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setRange(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  range === item.id ? 'bg-emerald-500 text-white shadow' : 'text-gray-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            onClick={fetchData}
            className="p-2 rounded-lg border border-white/10 hover:bg-white/5 transition-colors"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 text-gray-300 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <a href="/api/admin/gsc/auth" className="admin-btn admin-btn-primary flex items-center gap-2 text-xs">
            <ExternalLink className="w-3.5 h-3.5" /> Hubungkan Ulang / GA4 Permission
          </a>
        </div>
      </div>

      {/* Note: GSC delay */}
      <div className="text-xs px-4 py-2.5 rounded-lg border border-blue-500/20 bg-blue-500/10 text-blue-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span>ℹ️ Data Google Search Console tertunda 2-3 hari. Rentang dihitung mundur dari 3 hari lalu.</span>
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="GA4 Property ID (cth: 384729102)"
            id="gaPropertyInput"
            className="px-2.5 py-1 text-xs rounded border border-white/20 bg-black/40 text-white placeholder-gray-400 focus:outline-none focus:border-cyan-500"
          />
          <button
            onClick={async () => {
              const val = (document.getElementById('gaPropertyInput') as HTMLInputElement)?.value;
              if (!val) { alert('Masukkan GA4 Property ID terlebih dahulu'); return; }
              const res = await fetch('/api/admin/ga4/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ga_property_id: val })
              });
              const json = await res.json();
              if (json.success) {
                alert('GA4 Property ID berhasil disimpan! Halaman akan direfresh.');
                window.location.reload();
              } else {
                alert('Gagal menyimpan: ' + (json.error || 'Unknown error'));
              }
            }}
            className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white font-medium rounded text-xs"
          >
            Simpan GA ID
          </button>
        </div>
        {selectedCountry && (
          <button
            onClick={() => setSelectedCountry('')}
            className="underline font-semibold hover:text-white"
          >
            Reset Filter Negara ({formatCountry(selectedCountry)})
          </button>
        )}
      </div>

      {/* Error / Reconnect Banner */}
      {(errorMsg || !isConnected) && (
        <div className="admin-card p-6 border-amber-500/30 bg-amber-500/5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-amber-400 shrink-0" />
              <div>
                <h3 className="text-base font-semibold" style={{ color: 'var(--admin-text)' }}>
                  {!isConnected ? 'Google Search Console Belum Terhubung' : 'GSC Authentication Required'}
                </h3>
                <p className="text-sm text-gray-300 mt-0.5">
                  {errorMsg || 'Hubungkan akun Gmail Anda yang memiliki akses ke properti Search Console siripku.com.'}
                </p>
              </div>
            </div>
            <a href="/api/admin/gsc/auth" className="admin-btn admin-btn-primary shrink-0">
              Hubungkan Ulang Google Search Console
            </a>
          </div>
        </div>
      )}

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="admin-card p-5">
          <p className="text-xs font-medium mb-1" style={{ color: 'var(--admin-text-muted)' }}>Total Clicks</p>
          <p className="text-3xl font-bold text-emerald-400">
            {loading ? '...' : overview.clicks.toLocaleString('id-ID')}
          </p>
          <span className="text-[10px] text-gray-400 mt-1 block">Total klik pencarian organik</span>
        </div>

        <div className="admin-card p-5">
          <p className="text-xs font-medium mb-1" style={{ color: 'var(--admin-text-muted)' }}>Total Impressions</p>
          <p className="text-3xl font-bold text-cyan-400">
            {loading ? '...' : overview.impressions.toLocaleString('id-ID')}
          </p>
          <span className="text-[10px] text-gray-400 mt-1 block">Tayangan di hasil pencarian</span>
        </div>

        <div className="admin-card p-5">
          <p className="text-xs font-medium mb-1" style={{ color: 'var(--admin-text-muted)' }}>Average CTR</p>
          <p className="text-3xl font-bold text-purple-400">
            {loading ? '...' : `${(overview.ctr * 100).toFixed(2)}%`}
          </p>
          <span className="text-[10px] text-gray-400 mt-1 block">Click-Through Rate rata-rata</span>
        </div>

        <div className="admin-card p-5">
          <p className="text-xs font-medium mb-1" style={{ color: 'var(--admin-text-muted)' }}>Average Position</p>
          <p className="text-3xl font-bold text-amber-400">
            {loading ? '...' : overview.position.toFixed(1)}
          </p>
          <span className="text-[10px] text-gray-400 mt-1 block">Posisi SERP rata-rata (semakin kecil semakin baik)</span>
        </div>
      </div>

      {/* Clicks & Impressions Trend Chart */}
      <div className="admin-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>Tren Performa Harian</h2>
            <p className="text-xs text-gray-400">Klik dan Impresi organik per tanggal</p>
          </div>
          <TrendingUp className="w-5 h-5 text-emerald-400" />
        </div>

        <div className="h-[320px] w-full">
          {loading ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-400">Memuat grafik...</div>
          ) : dateRows.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-gray-400">Belum ada data untuk rentang ini.</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dateRows} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} tickFormatter={(v) => v.slice(5)} />
                <YAxis yAxisId="left" stroke="#34d399" fontSize={11} />
                <YAxis yAxisId="right" orientation="right" stroke="#22d3ee" fontSize={11} />
                <Tooltip
                  content={({ active, payload, label }: any) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="p-3 bg-gray-900 border border-white/10 rounded-lg shadow-xl text-xs space-y-1">
                          <p className="font-semibold text-gray-200">{label}</p>
                          <p className="text-emerald-400">Clicks: {payload[0]?.value}</p>
                          <p className="text-cyan-400">Impressions: {payload[1]?.value}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Line yAxisId="left" type="monotone" dataKey="clicks" stroke="#34d399" strokeWidth={2} dot={false} name="Clicks" />
                <Line yAxisId="right" type="monotone" dataKey="impressions" stroke="#22d3ee" strokeWidth={2} dot={false} name="Impressions" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Countries (Bar Chart + Drilldown) */}
        <div className="admin-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>Top Negara (Traffic Negara Asal)</h2>
              <p className="text-xs text-gray-400">Klik untuk memfilter semua data berdasarkan negara</p>
            </div>
            <Globe className="w-5 h-5 text-cyan-400" />
          </div>

          <div className="h-[260px] w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center text-sm text-gray-400">Memuat negara...</div>
            ) : countryRows.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-gray-400">Belum ada data negara.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={countryRows.slice(0, 8)}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                  onClick={(state: any) => {
                    if (state && state.activePayload && state.activePayload[0]) {
                      setSelectedCountry(state.activePayload[0].payload.keys[0]);
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" stroke="#9ca3af" fontSize={11} />
                  <YAxis
                    type="category"
                    dataKey="keys[0]"
                    stroke="#9ca3af"
                    fontSize={11}
                    tickFormatter={(v) => formatCountry(v)}
                  />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    formatter={(val: any, name: any) => [val, name === 'clicks' ? 'Clicks' : 'Impressions']}
                    labelFormatter={(label) => formatCountry(label)}
                  />
                  <Bar dataKey="clicks" fill="#34d399" radius={[0, 4, 4, 0]} name="Clicks" cursor="pointer" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Device Breakdown Donut */}
        <div className="admin-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>Perangkat (Device)</h2>
              <Monitor className="w-5 h-5 text-purple-400" />
            </div>
            <p className="text-xs text-gray-400 mb-2">Distribusi klik berdasar device</p>
          </div>

          <div className="h-[200px] w-full flex items-center justify-center">
            {loading ? (
              <div className="text-sm text-gray-400">Memuat perangkat...</div>
            ) : deviceRows.length === 0 ? (
              <div className="text-sm text-gray-400">Belum ada data perangkat.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={deviceRows.map((d) => ({
                      name: d.keys[0].toUpperCase(),
                      value: d.clicks,
                    }))}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {deviceRows.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={['#34d399', '#22d3ee', '#c084fc', '#f472b6'][index % 4]} />
                    ))}
                  </Pie>
                  <Legend formatter={(value) => <span className="text-xs text-gray-300">{value}</span>} />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Top Pages Table */}
        <div className="admin-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>Top Halaman (Pages)</h2>
              <p className="text-xs text-gray-400">Halaman yang paling banyak dikunjungi dari pencarian</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari URL..."
                  value={searchPage}
                  onChange={(e) => setSearchPage(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-white/10 bg-transparent text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                onClick={() => exportCSV('top-pages.csv', filteredPages.map((p: any) => ({ Page: p.keys[0], Clicks: p.clicks, Impressions: p.impressions, CTR: (p.ctr * 100).toFixed(2) + '%', Position: p.position.toFixed(1) })), ['Page', 'Clicks', 'Impressions', 'CTR', 'Position'])}
                className="p-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-gray-300"
                title="Ekspor CSV"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[350px]">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>URL Halaman</th>
                  <th className="text-right">Clicks</th>
                  <th className="text-right">Impressions</th>
                  <th className="text-right">CTR</th>
                  <th className="text-right">Pos.</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="text-center py-6 text-gray-400">Memuat halaman...</td>
                  </tr>
                ) : filteredPages.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-6 text-gray-400">Tidak ada data halaman.</td>
                  </tr>
                ) : (
                  filteredPages.map((p: any, i: number) => (
                    <tr key={i}>
                      <td className="text-xs font-medium text-emerald-400 max-w-[240px] truncate">
                        <a href={p.keys[0]} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:underline">
                          <span className="truncate">{p.keys[0]}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </td>
                      <td className="text-xs text-right font-semibold">{p.clicks.toLocaleString('id-ID')}</td>
                      <td className="text-xs text-right text-gray-300">{p.impressions.toLocaleString('id-ID')}</td>
                      <td className="text-xs text-right text-purple-400">{(p.ctr * 100).toFixed(1)}%</td>
                      <td className="text-xs text-right text-amber-400">{p.position.toFixed(1)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Keywords Table */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          {/* GA4 Top Pages */}
          <div className="admin-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>Top Halaman (Google Analytics 4)</h2>
                <p className="text-xs text-gray-400">Halaman yang paling sering dikunjungi visitor</p>
              </div>
              <Monitor className="w-5 h-5 text-cyan-400" />
            </div>
            <div className="overflow-x-auto max-h-[300px]">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Path Halaman</th>
                    <th className="text-right">Views</th>
                    <th className="text-right">Users</th>
                  </tr>
                </thead>
                <tbody>
                  {gaLoading ? (
                    <tr>
                      <td colSpan={3} className="text-center py-6 text-gray-400">Memuat GA4 data...</td>
                    </tr>
                  ) : gaPages.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-6 text-gray-400">Belum ada data GA4 / pastikan GA_PROPERTY_ID terisi.</td>
                    </tr>
                  ) : (
                    gaPages.map((row: any, i: number) => (
                      <tr key={i}>
                        <td className="text-xs font-medium text-white max-w-[220px] truncate" title={row.dimensionValues[0]?.value}>
                          {row.dimensionValues[0]?.value}
                        </td>
                        <td className="text-xs text-right font-semibold text-cyan-400">
                          {Number(row.metricValues[0]?.value || 0).toLocaleString('id-ID')}
                        </td>
                        <td className="text-xs text-right text-gray-300">
                          {Number(row.metricValues[1]?.value || 0).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* GA4 Countries */}
          <div className="admin-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>Negara Asal Visitor (GA4)</h2>
                <p className="text-xs text-gray-400">Demografi negara pengunjung situs</p>
              </div>
              <Globe className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="overflow-x-auto max-h-[300px]">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Negara</th>
                    <th className="text-right">Views</th>
                    <th className="text-right">Users</th>
                  </tr>
                </thead>
                <tbody>
                  {gaLoading ? (
                    <tr>
                      <td colSpan={3} className="text-center py-6 text-gray-400">Memuat GA4 data...</td>
                    </tr>
                  ) : gaCountries.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center py-6 text-gray-400">Belum ada data negara.</td>
                    </tr>
                  ) : (
                    gaCountries.map((row: any, i: number) => (
                      <tr key={i}>
                        <td className="text-xs font-medium text-white">
                          {formatCountry(row.dimensionValues[0]?.value)}
                        </td>
                        <td className="text-xs text-right font-semibold text-emerald-400">
                          {Number(row.metricValues[0]?.value || 0).toLocaleString('id-ID')}
                        </td>
                        <td className="text-xs text-right text-gray-300">
                          {Number(row.metricValues[1]?.value || 0).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Top Keywords Table */}
        <div className="admin-card p-6 mt-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>Top Kata Kunci (Keywords)</h2>
              <p className="text-xs text-gray-400">Kata kunci pencarian organik teratas</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari keyword..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-white/10 bg-transparent text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                onClick={() => exportCSV('top-keywords.csv', filteredQueries.map((q: any) => ({ Keyword: q.keys[0], Clicks: q.clicks, Impressions: q.impressions, CTR: (q.ctr * 100).toFixed(2) + '%', Position: q.position.toFixed(1) })), ['Keyword', 'Clicks', 'Impressions', 'CTR', 'Position'])}
                className="p-1.5 rounded-lg border border-white/10 hover:bg-white/5 text-gray-300"
                title="Ekspor CSV"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[350px]">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Kata Kunci</th>
                  <th className="text-right">Clicks</th>
                  <th className="text-right">Impressions</th>
                  <th className="text-right">CTR</th>
                  <th className="text-right">Pos.</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="text-center py-6 text-gray-400">Memuat keyword...</td>
                  </tr>
                ) : filteredQueries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-6 text-gray-400">Tidak ada data keyword.</td>
                  </tr>
                ) : (
                  filteredQueries.map((q: any, i: number) => (
                    <tr key={i}>
                      <td className="text-xs font-medium text-white max-w-[200px] truncate" title={q.keys[0]}>
                        {q.keys[0]}
                      </td>
                      <td className="text-xs text-right font-semibold">{q.clicks.toLocaleString('id-ID')}</td>
                      <td className="text-xs text-right text-gray-300">{q.impressions.toLocaleString('id-ID')}</td>
                      <td className="text-xs text-right text-purple-400">{(q.ctr * 100).toFixed(1)}%</td>
                      <td className="text-xs text-right text-amber-400">{q.position.toFixed(1)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
