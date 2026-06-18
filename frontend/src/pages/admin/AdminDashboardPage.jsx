import { useEffect, useState } from "react";
import { api, money } from "@/lib/api";
import { ArrowUpRight, Package, Users, ShoppingCart, DollarSign } from "lucide-react";
import { Link } from "react-router-dom";
import { LineChart, Line, ResponsiveContainer, XAxis, Tooltip, BarChart, Bar } from "recharts";
import { Badge } from "@/components/ui/badge";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/admin/stats").then(({ data }) => setStats(data));
  }, []);

  if (!stats) return <div className="p-10 text-sm text-zinc-500">Loading dashboard…</div>;

  return (
    <div className="p-8 lg:p-10" data-testid="admin-dashboard">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-10">
        <div>
          <div className="overline text-zinc-500 mb-2">Overview</div>
          <h1 className="font-display text-4xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-zinc-500 mt-2">Real-time signals from your storefront.</p>
        </div>
      </div>

      {/* Hero metric */}
      <div className="grid lg:grid-cols-[2fr_1fr_1fr_1fr] gap-4">
        <div className="bg-zinc-900 text-white rounded-md p-8 row-span-1 lg:row-span-2 relative overflow-hidden">
          <div className="overline text-zinc-400">Total revenue</div>
          <div className="text-5xl lg:text-6xl font-display font-bold font-mono-tab mt-2" data-testid="metric-revenue">{money(stats.revenue)}</div>
          <div className="text-xs text-emerald-400 mt-2 font-mono-tab">All-time GMV</div>
          <div className="mt-8 h-40">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.revenue_series}>
                <XAxis dataKey="date" hide />
                <Tooltip
                  contentStyle={{ background: "#0a0a0a", border: "1px solid #27272a", color: "white", fontSize: 12 }}
                  formatter={(v) => money(v)}
                />
                <Line type="monotone" dataKey="value" stroke="#ffffff" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <StatCard icon={ShoppingCart} label="Orders" value={stats.total_orders} testid="metric-orders" />
        <StatCard icon={Package} label="Products" value={stats.total_products} testid="metric-products" />
        <StatCard icon={Users} label="Customers" value={stats.total_users} testid="metric-users" />
        <StatCard icon={DollarSign} label="Avg. order" value={money(stats.total_orders > 0 ? stats.revenue / stats.total_orders : 0)} testid="metric-aov" />
        <div className="border border-zinc-200 bg-white rounded-md p-5">
          <div className="overline text-zinc-500 mb-3">Top category</div>
          <div className="text-lg font-display font-bold">{stats.categories[0]?.name || "—"}</div>
          <div className="text-xs text-zinc-500 font-mono-tab mt-1">{stats.categories[0]?.count || 0} products</div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[2fr_1fr] gap-6 mt-10">
        {/* Recent orders */}
        <div className="border border-zinc-200 bg-white rounded-md">
          <div className="flex items-center justify-between p-5 border-b border-zinc-200">
            <div>
              <div className="text-base font-semibold">Recent orders</div>
              <div className="text-xs text-zinc-500">Latest activity from your store</div>
            </div>
            <Link to="/admin/orders" className="text-xs text-zinc-900 hover:text-[#002FA7] flex items-center gap-1">
              All orders <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <table className="w-full text-sm">
            <thead className="text-xs text-zinc-500 border-b border-zinc-200">
              <tr><th className="text-left px-5 py-2 font-medium">Tracking</th><th className="text-left px-5 py-2 font-medium">Customer</th><th className="text-left px-5 py-2 font-medium">Status</th><th className="text-right px-5 py-2 font-medium">Total</th></tr>
            </thead>
            <tbody>
              {stats.recent_orders.map((o) => (
                <tr key={o.id} className="border-b border-zinc-100 hover:bg-zinc-50">
                  <td className="px-5 py-3 font-mono-tab text-xs">{o.tracking_code}</td>
                  <td className="px-5 py-3 text-zinc-600">{o.user_email}</td>
                  <td className="px-5 py-3"><Badge className="bg-zinc-100 text-zinc-900 rounded-sm border-0 capitalize">{o.status}</Badge></td>
                  <td className="px-5 py-3 text-right font-mono-tab">{money(o.total)}</td>
                </tr>
              ))}
              {stats.recent_orders.length === 0 && (
                <tr><td colSpan={4} className="px-5 py-10 text-center text-xs text-zinc-400">No orders yet</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Categories chart */}
        <div className="border border-zinc-200 bg-white rounded-md p-5">
          <div className="text-base font-semibold mb-1">Products by category</div>
          <div className="text-xs text-zinc-500 mb-6">Inventory distribution</div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.categories}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#71717a" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "white", border: "1px solid #e4e4e7", fontSize: 12 }} />
                <Bar dataKey="count" fill="#002FA7" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, testid }) {
  return (
    <div className="border border-zinc-200 bg-white rounded-md p-5" data-testid={testid}>
      <div className="flex items-center justify-between">
        <div className="overline text-zinc-500">{label}</div>
        <Icon className="w-4 h-4 text-zinc-400" />
      </div>
      <div className="text-3xl font-display font-bold font-mono-tab mt-3">{value}</div>
    </div>
  );
}
