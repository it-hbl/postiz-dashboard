'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, CartesianGrid, Legend
} from 'recharts';

// Types
interface Integration {
  id: string;
  name: string;
  identifier: string;
  picture: string;
  profile: string;
  customer?: { id: string; name: string };
}

interface MetricData {
  total: string;
  date: string;
}

interface Metric {
  label: string;
  percentageChange: number;
  data: MetricData[];
}

interface Post {
  id: string;
  content: string;
  publishDate: string;
  releaseURL: string;
  state: string;
  integration: {
    id: string;
    providerIdentifier: string;
    name: string;
    picture: string;
  };
}

// Account mapping
const ACCOUNTS: Record<string, { persona: string; integrations: string[] }> = {
  'sofia.nayyy': {
    persona: 'sofia.nayyy',
    integrations: [
      'cmmgzc07n018rpe0ye477gyny', // TikTok
      'cmmgzboxy018ppe0y2e0qi6mn', // YouTube
      'cmmgzatat018lpe0ygvaqx86g', // Instagram
    ],
  },
  'sof.nauee': {
    persona: 'sof.nauee',
    integrations: [
      'cmmh1iefb01okqw0y17jed1o5', // TikTok
      'cmmh0paq501blpe0yzta3z01b', // YouTube
      'cmmh0uevu01bupe0yt9dkujv6', // Instagram
    ],
  },
};

const PLATFORM_COLORS: Record<string, string> = {
  tiktok: '#00f2ea',
  'instagram-standalone': '#E4405F',
  youtube: '#FF0000',
};

const PLATFORM_LABELS: Record<string, string> = {
  tiktok: 'TikTok',
  'instagram-standalone': 'Instagram',
  youtube: 'YouTube',
};

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').trim();
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toString();
}

// Components
function StatCard({ label, value, change, icon }: { label: string; value: string; change?: number; icon: string }) {
  return (
    <div className="bg-[#12121a] border border-[#2a2a3e] rounded-xl p-5 hover:border-[#8b5cf6]/40 transition-colors">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[#71717a] text-sm">{label}</span>
        <span className="text-xl">{icon}</span>
      </div>
      <div className="text-2xl font-bold">{value}</div>
      {change !== undefined && change !== 0 && (
        <div className={`text-xs mt-1 ${change > 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'}`}>
          {change > 0 ? '↑' : '↓'} {Math.abs(change).toFixed(1)}%
        </div>
      )}
    </div>
  );
}

function PlatformBadge({ identifier }: { identifier: string }) {
  const color = PLATFORM_COLORS[identifier] || '#888';
  const label = PLATFORM_LABELS[identifier] || identifier;
  return (
    <span
      className="text-xs px-2 py-0.5 rounded-full font-medium"
      style={{ backgroundColor: color + '20', color }}
    >
      {label}
    </span>
  );
}

export default function Dashboard() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [analytics, setAnalytics] = useState<Record<string, Metric[]>>({});
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    try {
      // Fetch integrations
      const intRes = await fetch('/api/integrations');
      const intData: Integration[] = await intRes.json();
      setIntegrations(intData);

      // Fetch analytics for all integrations
      const analyticsMap: Record<string, Metric[]> = {};
      await Promise.all(
        intData.map(async (int) => {
          const res = await fetch(`/api/analytics/${int.id}`);
          analyticsMap[int.id] = await res.json();
        })
      );
      setAnalytics(analyticsMap);

      // Fetch posts
      const postsRes = await fetch('/api/posts?startDate=2024-01-01&endDate=2026-12-31');
      const postsData = await postsRes.json();
      setPosts(postsData.posts || []);

      setLastUpdate(new Date());
    } catch (e) {
      console.error('Fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Compute totals
  const getMetricValue = (integrationId: string, label: string): number => {
    const metrics = analytics[integrationId];
    if (!metrics) return 0;
    const metric = metrics.find((m) => m.label === label);
    if (!metric || !metric.data.length) return 0;
    return parseInt(metric.data[metric.data.length - 1].total) || 0;
  };

  const allIntegrationIds = Object.values(ACCOUNTS).flatMap((a) => a.integrations);

  const totalFollowers = allIntegrationIds.reduce((sum, id) => sum + getMetricValue(id, 'Followers'), 0);
  const totalViews = allIntegrationIds.reduce((sum, id) => sum + getMetricValue(id, 'Views'), 0);
  const totalLikes = allIntegrationIds.reduce((sum, id) => sum + getMetricValue(id, 'Total Likes') + getMetricValue(id, 'Recent Likes'), 0);
  const totalPosts = posts.length;

  // Platform distribution data
  const platformData = Object.entries(PLATFORM_LABELS).map(([key, label]) => {
    const ids = integrations.filter((i) => i.identifier === key).map((i) => i.id);
    const followers = ids.reduce((s, id) => s + getMetricValue(id, 'Followers'), 0);
    return { name: label, value: followers, color: PLATFORM_COLORS[key] };
  });

  // Per-account data
  const accountData = Object.entries(ACCOUNTS).map(([key, account]) => {
    const followers = account.integrations.reduce((s, id) => s + getMetricValue(id, 'Followers'), 0);
    const views = account.integrations.reduce((s, id) => s + getMetricValue(id, 'Views'), 0);
    const likes = account.integrations.reduce((s, id) => s + getMetricValue(id, 'Total Likes') + getMetricValue(id, 'Recent Likes'), 0);
    const accountPosts = posts.filter((p) => account.integrations.includes(p.integration.id));
    return { name: key, followers, views, likes, posts: accountPosts.length, integrations: account.integrations };
  });

  // Time series - aggregate followers by date
  const timeSeriesMap = new Map<string, number>();
  allIntegrationIds.forEach((id) => {
    const metrics = analytics[id];
    if (!metrics) return;
    const followersMetric = metrics.find((m) => m.label === 'Followers');
    followersMetric?.data.forEach((d) => {
      timeSeriesMap.set(d.date, (timeSeriesMap.get(d.date) || 0) + parseInt(d.total));
    });
  });
  const timeSeriesData = Array.from(timeSeriesMap.entries())
    .map(([date, followers]) => ({ date, followers }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Bar chart data per account per platform
  const barData = Object.entries(PLATFORM_LABELS).map(([key, label]) => {
    const row: Record<string, string | number> = { platform: label };
    Object.entries(ACCOUNTS).forEach(([persona, account]) => {
      const int = integrations.find((i) => i.identifier === key && account.integrations.includes(i.id));
      row[persona] = int ? getMetricValue(int.id, 'Followers') : 0;
    });
    return row;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-10 h-10 border-4 border-[#8b5cf6] border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-[#71717a]">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] p-4 md:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-[#8b5cf6] to-[#ec4899] bg-clip-text text-transparent">
            Postiz Analytics
          </h1>
          <p className="text-[#71717a] text-sm mt-1">Social media dashboard for sofia.nayyy & sof.nauee</p>
        </div>
        {lastUpdate && (
          <div className="text-xs text-[#71717a]">
            Updated {lastUpdate.toLocaleTimeString()}
          </div>
        )}
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Followers" value={formatNumber(totalFollowers)} icon="👥" />
        <StatCard label="Total Views" value={formatNumber(totalViews)} icon="👁️" />
        <StatCard label="Total Likes" value={formatNumber(totalLikes)} icon="❤️" />
        <StatCard label="Total Posts" value={formatNumber(totalPosts)} icon="📝" />
      </div>

      {/* Per-Account Breakdown */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {accountData.map((account) => (
          <div key={account.name} className="bg-[#12121a] border border-[#2a2a3e] rounded-xl p-5">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#8b5cf6]" />
              {account.name}
            </h3>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-[#1a1a2e] rounded-lg p-3">
                <div className="text-xs text-[#71717a]">Followers</div>
                <div className="text-lg font-bold">{formatNumber(account.followers)}</div>
              </div>
              <div className="bg-[#1a1a2e] rounded-lg p-3">
                <div className="text-xs text-[#71717a]">Views</div>
                <div className="text-lg font-bold">{formatNumber(account.views)}</div>
              </div>
              <div className="bg-[#1a1a2e] rounded-lg p-3">
                <div className="text-xs text-[#71717a]">Likes</div>
                <div className="text-lg font-bold">{formatNumber(account.likes)}</div>
              </div>
              <div className="bg-[#1a1a2e] rounded-lg p-3">
                <div className="text-xs text-[#71717a]">Posts</div>
                <div className="text-lg font-bold">{account.posts}</div>
              </div>
            </div>
            {/* Platform breakdown */}
            <div className="space-y-2">
              {account.integrations.map((intId) => {
                const int = integrations.find((i) => i.id === intId);
                if (!int) return null;
                return (
                  <div key={intId} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      {int.picture && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={int.picture} alt="" className="w-5 h-5 rounded-full" />
                      )}
                      <PlatformBadge identifier={int.identifier} />
                      <span className="text-[#71717a]">{int.profile}</span>
                    </div>
                    <span className="font-medium">{formatNumber(getMetricValue(intId, 'Followers'))} followers</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-6 mb-8">
        {/* Followers Time Series */}
        <div className="bg-[#12121a] border border-[#2a2a3e] rounded-xl p-5">
          <h3 className="text-lg font-semibold mb-4">Followers Growth</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={timeSeriesData}>
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
              <XAxis dataKey="date" stroke="#71717a" fontSize={12} />
              <YAxis stroke="#71717a" fontSize={12} />
              <Tooltip
                contentStyle={{ background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: '8px' }}
                labelStyle={{ color: '#e4e4e7' }}
              />
              <Area type="monotone" dataKey="followers" stroke="#8b5cf6" fill="url(#grad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Platform Distribution */}
        <div className="bg-[#12121a] border border-[#2a2a3e] rounded-xl p-5">
          <h3 className="text-lg font-semibold mb-4">Followers by Platform</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={platformData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                dataKey="value"
                label={({ name, value }) => `${name}: ${formatNumber(value)}`}
              >
                {platformData.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: '8px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Followers by Account & Platform */}
      <div className="bg-[#12121a] border border-[#2a2a3e] rounded-xl p-5 mb-8">
        <h3 className="text-lg font-semibold mb-4">Followers by Account & Platform</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={barData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" />
            <XAxis dataKey="platform" stroke="#71717a" fontSize={12} />
            <YAxis stroke="#71717a" fontSize={12} />
            <Tooltip
              contentStyle={{ background: '#1a1a2e', border: '1px solid #2a2a3e', borderRadius: '8px' }}
            />
            <Legend />
            <Bar dataKey="sofia.nayyy" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            <Bar dataKey="sof.nauee" fill="#ec4899" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Posts Table */}
      <div className="bg-[#12121a] border border-[#2a2a3e] rounded-xl p-5">
        <h3 className="text-lg font-semibold mb-4">Post History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#71717a] border-b border-[#2a2a3e]">
                <th className="text-left py-3 px-2">Date</th>
                <th className="text-left py-3 px-2">Content</th>
                <th className="text-left py-3 px-2">Platform</th>
                <th className="text-left py-3 px-2">Account</th>
                <th className="text-left py-3 px-2">Status</th>
                <th className="text-left py-3 px-2">Link</th>
              </tr>
            </thead>
            <tbody>
              {posts
                .sort((a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime())
                .map((post) => (
                  <tr key={post.id} className="border-b border-[#2a2a3e]/50 hover:bg-[#1a1a2e]">
                    <td className="py-3 px-2 whitespace-nowrap text-[#71717a]">
                      {new Date(post.publishDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-2 max-w-[300px] truncate">
                      {stripHtml(post.content).slice(0, 80)}
                    </td>
                    <td className="py-3 px-2">
                      <PlatformBadge identifier={post.integration.providerIdentifier} />
                    </td>
                    <td className="py-3 px-2 text-[#71717a]">{post.integration.name}</td>
                    <td className="py-3 px-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          post.state === 'PUBLISHED'
                            ? 'bg-[#22c55e]/20 text-[#22c55e]'
                            : post.state === 'DRAFT'
                            ? 'bg-[#f97316]/20 text-[#f97316]'
                            : 'bg-[#3b82f6]/20 text-[#3b82f6]'
                        }`}
                      >
                        {post.state}
                      </span>
                    </td>
                    <td className="py-3 px-2">
                      {post.releaseURL && (
                        <a
                          href={post.releaseURL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#8b5cf6] hover:underline"
                        >
                          View →
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {posts.length === 0 && (
            <div className="text-center py-8 text-[#71717a]">No posts found</div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-[#71717a] text-xs mt-8 pb-4">
        Auto-refreshes every 5 minutes • Powered by Postiz API
      </div>
    </div>
  );
}
