'use client';

import { useMemo } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, CartesianGrid, Legend
} from 'recharts';
import { ACCOUNTS_DATA, POSTS_DATA } from './lib/data';

const PLATFORM_COLORS: Record<string, string> = {
  tiktok: '#00f2ea',
  instagram: '#E4405F',
  youtube: '#FF0000',
};

const PLATFORM_ICONS: Record<string, string> = {
  tiktok: '🎵',
  instagram: '📸',
  youtube: '▶️',
};

function fmt(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toLocaleString();
}

function pctChange(current: number, prior: number): number | null {
  if (!prior) return null;
  return ((current - prior) / prior) * 100;
}

function StatCard({ label, value, subtext, icon, accent }: { label: string; value: string; subtext?: string; icon: string; accent?: string }) {
  return (
    <div className="bg-[#12121a] border border-[#2a2a3e] rounded-xl p-5 hover:border-[#8b5cf6]/40 transition-all hover:shadow-lg hover:shadow-[#8b5cf6]/5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[#71717a] text-xs uppercase tracking-wider font-medium">{label}</span>
        <span className="text-xl">{icon}</span>
      </div>
      <div className={`text-3xl font-black tabular-nums ${accent || 'text-white'}`}>{value}</div>
      {subtext && <div className="text-xs text-[#71717a] mt-1">{subtext}</div>}
    </div>
  );
}

function PlatformBadge({ platform }: { platform: string }) {
  const color = PLATFORM_COLORS[platform.toLowerCase()] || '#888';
  return (
    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: color + '20', color }}>
      {PLATFORM_ICONS[platform.toLowerCase()] || ''} {platform}
    </span>
  );
}

export default function Dashboard() {
  const accounts = useMemo(() => Object.entries(ACCOUNTS_DATA), []);

  // Totals
  const totals = useMemo(() => {
    let followers = 0, views = 0, likes = 0, videos = 0;
    for (const [, acc] of accounts) {
      for (const [, p] of Object.entries(acc.platforms)) {
        followers += (p as any).followers || (p as any).subscribers || 0;
        views += p.views || 0;
        likes += p.likes || 0;
        videos += (p as any).videos || (p as any).posts || 0;
      }
    }
    return { followers, views, likes, videos };
  }, [accounts]);

  // Growth chart (aggregate followers over time)
  const growthData = useMemo(() => {
    const byDate: Record<string, { followers: number; views: number }> = {};
    for (const [, acc] of accounts) {
      for (const [, p] of Object.entries(acc.platforms)) {
        for (const h of p.history) {
          if (!byDate[h.date]) byDate[h.date] = { followers: 0, views: 0 };
          byDate[h.date].followers += h.followers;
          byDate[h.date].views += h.views;
        }
      }
    }
    return Object.entries(byDate).map(([date, d]) => ({ date: date.slice(5), ...d })).sort((a, b) => a.date.localeCompare(b.date));
  }, [accounts]);

  // Platform distribution
  const platformDist = useMemo(() => {
    const map: Record<string, number> = {};
    for (const [, acc] of accounts) {
      for (const [plat, p] of Object.entries(acc.platforms)) {
        const label = plat.charAt(0).toUpperCase() + plat.slice(1);
        map[label] = (map[label] || 0) + ((p as any).followers || (p as any).subscribers || 0);
      }
    }
    return Object.entries(map).map(([name, value]) => ({
      name, value, color: PLATFORM_COLORS[name.toLowerCase()] || '#888',
    }));
  }, [accounts]);

  // Bar chart: followers per account per platform
  const barData = useMemo(() => {
    return ['Tiktok', 'Instagram', 'Youtube'].map(plat => {
      const row: Record<string, string | number> = { platform: plat };
      for (const [name, acc] of accounts) {
        const p = (acc.platforms as any)[plat.toLowerCase()];
        row[name] = p ? (p.followers || p.subscribers || 0) : 0;
      }
      return row;
    });
  }, [accounts]);

  // Post metrics totals
  const postTotals = useMemo(() => {
    return POSTS_DATA.filter(p => p.state === 'PUBLISHED').reduce(
      (acc, p) => ({
        views: acc.views + p.metrics.views,
        likes: acc.likes + p.metrics.likes,
        comments: acc.comments + p.metrics.comments,
        shares: acc.shares + p.metrics.shares,
      }),
      { views: 0, likes: 0, comments: 0, shares: 0 }
    );
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Header */}
      <div className="border-b border-[#2a2a3e] bg-[#0a0a0f]/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-black bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] bg-clip-text text-transparent">
              Postiz Analytics
            </h1>
            <p className="text-[#71717a] text-xs mt-0.5">Social media performance · sofia.nayyy & sof.nauee</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#71717a]">Last updated</div>
            <div className="text-sm font-medium text-[#8b5cf6]">March 12, 2026</div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-8">
        {/* Overview Cards */}
        <section>
          <h2 className="text-xs uppercase tracking-[0.2em] text-[#71717a] font-medium mb-4">📊 Overview</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Total Followers" value={fmt(totals.followers)} icon="👥" subtext="Across all platforms" accent="text-[#8b5cf6]" />
            <StatCard label="Total Views" value={fmt(totals.views)} icon="👁️" subtext={`${fmt(postTotals.views)} from posts`} />
            <StatCard label="Total Likes" value={fmt(totals.likes)} icon="❤️" subtext={`${fmt(postTotals.comments)} comments`} />
            <StatCard label="Content Published" value={`${POSTS_DATA.filter(p => p.state === 'PUBLISHED').length}`} icon="📝" subtext={`${totals.videos} total videos/posts`} />
          </div>
        </section>

        {/* Per-Account Breakdown */}
        <section>
          <h2 className="text-xs uppercase tracking-[0.2em] text-[#71717a] font-medium mb-4">👤 Account Breakdown</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {accounts.map(([name, acc]) => {
              const totalF = Object.values(acc.platforms).reduce((s, p: any) => s + (p.followers || p.subscribers || 0), 0);
              const totalV = Object.values(acc.platforms).reduce((s, p: any) => s + (p.views || 0), 0);
              return (
                <div key={name} className="bg-[#12121a] border border-[#2a2a3e] rounded-xl overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-[#8b5cf6] to-[#ec4899]" />
                  <div className="p-5">
                    <div className="flex items-center gap-3 mb-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={acc.avatar} alt="" className="w-10 h-10 rounded-full ring-2 ring-[#8b5cf6]/30" />
                      <div>
                        <h3 className="font-bold text-lg">{name}</h3>
                        <span className="text-xs text-[#71717a]">{totalF} followers · {fmt(totalV)} views</span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {Object.entries(acc.platforms).map(([plat, p]: [string, any]) => {
                        const f = p.followers || p.subscribers || 0;
                        const dayPrior = p.history.length >= 2 ? p.history[p.history.length - 2].followers : 0;
                        const change = pctChange(f, dayPrior);
                        return (
                          <div key={plat} className="bg-[#1a1a2e] rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <PlatformBadge platform={plat.charAt(0).toUpperCase() + plat.slice(1)} />
                                <span className="text-xs text-[#71717a]">@{p.profile}</span>
                              </div>
                              {change !== null && (
                                <span className={`text-xs font-bold ${change > 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
                                  {change > 0 ? '↑' : '↓'} {Math.abs(change).toFixed(0)}%
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center">
                              <div>
                                <div className="text-lg font-bold tabular-nums">{fmt(f)}</div>
                                <div className="text-[9px] text-[#71717a] uppercase">{plat === 'youtube' ? 'Subs' : 'Followers'}</div>
                              </div>
                              <div>
                                <div className="text-lg font-bold tabular-nums">{fmt(p.views)}</div>
                                <div className="text-[9px] text-[#71717a] uppercase">Views</div>
                              </div>
                              <div>
                                <div className="text-lg font-bold tabular-nums">{fmt(p.likes)}</div>
                                <div className="text-[9px] text-[#71717a] uppercase">Likes</div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Charts */}
        <section>
          <h2 className="text-xs uppercase tracking-[0.2em] text-[#71717a] font-medium mb-4">📈 Growth & Distribution</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {/* Followers Growth */}
            <div className="bg-[#12121a] border border-[#2a2a3e] rounded-xl p-5">
              <h3 className="font-semibold mb-1">Followers Growth</h3>
              <p className="text-xs text-[#71717a] mb-4">Aggregate across all accounts & platforms</p>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={growthData}>
                  <defs>
                    <linearGradient id="gradF" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradV" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
                  <XAxis dataKey="date" stroke="#71717a" fontSize={11} />
                  <YAxis stroke="#71717a" fontSize={11} />
                  <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: '8px', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="followers" name="Followers" stroke="#8b5cf6" fill="url(#gradF)" strokeWidth={2} />
                  <Area type="monotone" dataKey="views" name="Views" stroke="#ec4899" fill="url(#gradV)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Platform Distribution */}
            <div className="bg-[#12121a] border border-[#2a2a3e] rounded-xl p-5">
              <h3 className="font-semibold mb-1">Followers by Platform</h3>
              <p className="text-xs text-[#71717a] mb-4">Distribution across TikTok, Instagram & YouTube</p>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={platformDist} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {platformDist.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: '8px', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 mt-2">
                {platformDist.map(p => (
                  <div key={p.name} className="flex items-center gap-1.5 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
                    <span className="text-[#71717a]">{p.name}</span>
                    <span className="font-bold">{fmt(p.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Followers by Account */}
        <section>
          <div className="bg-[#12121a] border border-[#2a2a3e] rounded-xl p-5">
            <h3 className="font-semibold mb-1">Followers by Account & Platform</h3>
            <p className="text-xs text-[#71717a] mb-4">Head-to-head comparison</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
                <XAxis dataKey="platform" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="sofia.nayyy" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="sof.nauee" fill="#ec4899" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Post History */}
        <section>
          <h2 className="text-xs uppercase tracking-[0.2em] text-[#71717a] font-medium mb-4">📋 Post History</h2>
          <div className="bg-[#12121a] border border-[#2a2a3e] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[#71717a] text-xs uppercase tracking-wider border-b border-[#2a2a3e] bg-[#0f0f18]">
                    <th className="text-left py-3 px-4">Date</th>
                    <th className="text-left py-3 px-4">Content</th>
                    <th className="text-left py-3 px-4">Account</th>
                    <th className="text-left py-3 px-4">Platforms</th>
                    <th className="text-right py-3 px-4">Views</th>
                    <th className="text-right py-3 px-4">Likes</th>
                    <th className="text-left py-3 px-4">Status</th>
                    <th className="text-left py-3 px-4">Links</th>
                  </tr>
                </thead>
                <tbody>
                  {POSTS_DATA.sort((a, b) => b.date.localeCompare(a.date)).map(post => (
                    <tr key={post.id} className="border-b border-[#2a2a3e]/40 hover:bg-[#1a1a2e] transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap text-[#71717a] tabular-nums">{post.date}</td>
                      <td className="py-3 px-4 max-w-[250px] truncate">{post.content}</td>
                      <td className="py-3 px-4 text-[#71717a]">{post.account}</td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1 flex-wrap">
                          {post.platforms.map(p => <PlatformBadge key={p} platform={p} />)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">{post.metrics.views > 0 ? fmt(post.metrics.views) : '—'}</td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">{post.metrics.likes > 0 ? fmt(post.metrics.likes) : '—'}</td>
                      <td className="py-3 px-4">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          post.state === 'PUBLISHED' ? 'bg-[#22c55e]/15 text-[#22c55e]' : 'bg-[#f97316]/15 text-[#f97316]'
                        }`}>{post.state}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1">
                          {Object.entries(post.urls).map(([plat, url]) => (
                            <a key={plat} href={url} target="_blank" rel="noopener noreferrer" className="text-[#8b5cf6] hover:text-[#a78bfa] text-xs hover:underline">
                              {PLATFORM_ICONS[plat] || '🔗'}
                            </a>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Post Performance Summary */}
        <section>
          <h2 className="text-xs uppercase tracking-[0.2em] text-[#71717a] font-medium mb-4">⚡ Post Performance Summary</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard label="Post Views" value={fmt(postTotals.views)} icon="👁️" />
            <StatCard label="Post Likes" value={fmt(postTotals.likes)} icon="❤️" />
            <StatCard label="Comments" value={fmt(postTotals.comments)} icon="💬" />
            <StatCard label="Shares" value={fmt(postTotals.shares)} icon="🔄" />
          </div>
        </section>

        {/* Footer */}
        <div className="text-center text-[#52525b] text-xs pt-4 pb-8 border-t border-[#2a2a3e]">
          Postiz Analytics Dashboard · Data as of March 12, 2026 · Powered by Postiz API
        </div>
      </div>
    </div>
  );
}
