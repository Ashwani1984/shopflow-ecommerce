import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, money } from "@/lib/api";
import { Badge } from "@/components/ui/badge";

const statusColors = {
  processing: "bg-zinc-100 text-zinc-900",
  shipped: "bg-blue-50 text-blue-900",
  delivered: "bg-emerald-50 text-emerald-900",
  cancelled: "bg-red-50 text-red-900",
};

export function OrdersPage() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.get("/orders").then(({ data }) => setOrders(data));
  }, []);

  return (
    <div className="max-w-[1100px] mx-auto px-6 lg:px-10 py-12" data-testid="orders-page">
      <div className="overline text-zinc-500 mb-2">Account</div>
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">Your orders</h1>

      {orders.length === 0 ? (
        <div className="border border-dashed border-zinc-200 rounded-md py-20 text-center mt-10 text-sm text-zinc-500">No orders yet.</div>
      ) : (
        <ul className="mt-10 space-y-4">
          {orders.map((o) => (
            <li key={o.id}>
              <Link to={`/orders/${o.id}`} className="block border border-zinc-200 bg-white rounded-md p-5 card-hover" data-testid={`order-row-${o.id}`}>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 items-center">
                  <div>
                    <div className="overline text-zinc-400 mb-1">Tracking</div>
                    <div className="text-sm font-semibold font-mono-tab">{o.tracking_code}</div>
                  </div>
                  <div>
                    <div className="overline text-zinc-400 mb-1">Placed</div>
                    <div className="text-sm font-mono-tab">{new Date(o.created_at).toLocaleDateString()}</div>
                  </div>
                  <div>
                    <div className="overline text-zinc-400 mb-1">Items</div>
                    <div className="text-sm font-mono-tab">{o.items.length}</div>
                  </div>
                  <div>
                    <div className="overline text-zinc-400 mb-1">Total</div>
                    <div className="text-sm font-mono-tab font-semibold">{money(o.total)}</div>
                  </div>
                  <div>
                    <Badge className={`${statusColors[o.status] || "bg-zinc-100 text-zinc-900"} rounded-sm border-0`}>
                      {o.status}
                    </Badge>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    api.get(`/orders/${id}`).then(({ data }) => setOrder(data));
  }, [id]);

  if (!order) return <div className="max-w-3xl mx-auto px-6 py-20 text-sm text-zinc-500">Loading…</div>;

  const steps = ["processing", "shipped", "delivered"];
  const stepIdx = order.status === "cancelled" ? -1 : steps.indexOf(order.status);

  return (
    <div className="max-w-[1100px] mx-auto px-6 lg:px-10 py-12" data-testid="order-detail-page">
      <Link to="/orders" className="overline text-zinc-500 hover:text-zinc-900">← All orders</Link>
      <div className="mt-4 flex items-end justify-between flex-wrap gap-4">
        <div>
          <div className="overline text-zinc-500 mb-2">Order</div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight font-mono-tab">{order.tracking_code}</h1>
          <p className="text-sm text-zinc-500 mt-2">Placed {new Date(order.created_at).toLocaleString()}</p>
        </div>
        <Badge className={`${statusColors[order.status]} rounded-sm border-0 text-sm px-3 py-1`}>{order.status}</Badge>
      </div>

      {/* Tracking */}
      <div className="border border-zinc-200 bg-white rounded-md p-6 mt-10">
        <div className="overline text-zinc-500 mb-4">Tracking</div>
        <div className="flex items-center gap-2">
          {steps.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={`h-1 ${i <= stepIdx ? "bg-zinc-900" : "bg-zinc-200"}`} />
              <div className="text-xs mt-2 capitalize text-zinc-600">{s}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-10 mt-10">
        <div>
          <h2 className="font-display text-xl font-bold mb-4">Items</h2>
          <ul className="border-t border-zinc-200">
            {order.items.map((it) => (
              <li key={it.product_id} className="grid grid-cols-[64px_1fr_auto] gap-4 items-center py-4 border-b border-zinc-200">
                <div className="w-16 h-16 bg-zinc-100 rounded-md overflow-hidden">
                  {it.image && <img src={it.image} className="w-full h-full object-cover" alt="" />}
                </div>
                <div>
                  <div className="text-sm font-semibold">{it.name}</div>
                  <div className="text-xs text-zinc-500 font-mono-tab">Qty {it.quantity}</div>
                </div>
                <div className="text-sm font-mono-tab">{money(it.line_total)}</div>
              </li>
            ))}
          </ul>
        </div>
        <aside>
          <div className="border border-zinc-200 bg-white rounded-md p-6">
            <div className="overline text-zinc-500 mb-4">Summary</div>
            <dl className="text-sm space-y-2">
              <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd className="font-mono-tab">{money(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-zinc-500">Tax</dt><dd className="font-mono-tab">{money(order.tax)}</dd></div>
              <div className="flex justify-between"><dt className="text-zinc-500">Shipping</dt><dd className="font-mono-tab">{order.shipping === 0 ? "Free" : money(order.shipping)}</dd></div>
              <div className="flex justify-between border-t border-zinc-200 pt-3 mt-3 text-base font-semibold">
                <dt>Total</dt><dd className="font-mono-tab">{money(order.total)}</dd>
              </div>
            </dl>
            <div className="overline text-zinc-500 mt-6 mb-2">Shipping to</div>
            <div className="text-sm text-zinc-600 leading-relaxed">
              {order.shipping_address.full_name}<br />
              {order.shipping_address.address_line1}{order.shipping_address.address_line2 ? `, ${order.shipping_address.address_line2}` : ""}<br />
              {order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.postal_code}<br />
              {order.shipping_address.country}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
