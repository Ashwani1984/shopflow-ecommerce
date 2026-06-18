import { useEffect, useState } from "react";
import { api, money, API_BASE } from "@/lib/api";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);

  const load = () => api.get("/admin/orders").then(({ data }) => setOrders(data));
  useEffect(() => { load(); }, []);

  const setStatus = async (id, status) => {
    await api.put(`/admin/orders/${id}/status`, null, { params: { status } });
    toast.success("Status updated");
    load();
  };

  return (
    <div className="p-8 lg:p-10" data-testid="admin-orders-page">
      <div className="flex items-end justify-between mb-2 gap-4 flex-wrap">
        <div>
          <div className="overline text-zinc-500 mb-2">Operations</div>
          <h1 className="font-display text-4xl font-bold tracking-tight">Orders</h1>
          <p className="text-sm text-zinc-500 mt-2">{orders.length} orders</p>
        </div>
        <a href={`${API_BASE}/admin/orders/export.csv`} target="_blank" rel="noreferrer">
          <Button variant="outline" className="rounded-md border-zinc-300" data-testid="export-orders-csv">
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
        </a>
      </div>

      <div className="mt-8 border border-zinc-200 bg-white rounded-md overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-xs text-zinc-500 border-b border-zinc-200">
            <tr>
              <th className="text-left px-5 py-3 font-medium">Tracking</th>
              <th className="text-left px-5 py-3 font-medium">Customer</th>
              <th className="text-left px-5 py-3 font-medium">Placed</th>
              <th className="text-right px-5 py-3 font-medium">Items</th>
              <th className="text-right px-5 py-3 font-medium">Total</th>
              <th className="text-left px-5 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b border-zinc-100 hover:bg-zinc-50" data-testid={`admin-order-${o.id}`}>
                <td className="px-5 py-3 font-mono-tab text-xs font-medium">{o.tracking_code}</td>
                <td className="px-5 py-3 text-zinc-600">{o.user_email}</td>
                <td className="px-5 py-3 text-zinc-600 font-mono-tab text-xs">{new Date(o.created_at).toLocaleString()}</td>
                <td className="px-5 py-3 text-right font-mono-tab">{o.items.length}</td>
                <td className="px-5 py-3 text-right font-mono-tab font-semibold">{money(o.total)}</td>
                <td className="px-5 py-3">
                  <Select value={o.status} onValueChange={(v) => setStatus(o.id, v)}>
                    <SelectTrigger className="h-8 w-32 text-xs" data-testid={`status-select-${o.id}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="processing">Processing</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-xs text-zinc-400">No orders yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
