import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { api, money, formatApiErrorDetail } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function CheckoutPage() {
  const { cart } = useCart();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: user?.name || "",
    email: user?.email || "",
    address_line1: "",
    address_line2: "",
    city: "",
    state: "",
    postal_code: "",
    country: "United States",
    phone: "",
    payment_method: "card",
  });

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post("/checkout", {
        origin_url: window.location.origin,
        shipping: form,
      });
      if (data.checkout_url) {
        window.location.href = data.checkout_url;
        return;
      }
      toast.error("Could not start checkout");
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-12" data-testid="checkout-page">
      <div className="overline text-zinc-500 mb-2">Checkout</div>
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">Complete your order</h1>

      <form onSubmit={submit} className="grid lg:grid-cols-[1fr_380px] gap-10 mt-10">
        <div className="space-y-10">
          <section>
            <h2 className="font-display text-xl font-bold mb-4">Contact</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full name"><Input value={form.full_name} onChange={set("full_name")} required data-testid="co-full-name" /></Field>
              <Field label="Email"><Input type="email" value={form.email} onChange={set("email")} required data-testid="co-email" /></Field>
              <Field label="Phone"><Input value={form.phone} onChange={set("phone")} data-testid="co-phone" /></Field>
            </div>
          </section>
          <section>
            <h2 className="font-display text-xl font-bold mb-4">Shipping address</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Address line 1" full><Input value={form.address_line1} onChange={set("address_line1")} required data-testid="co-addr1" /></Field>
              <Field label="Address line 2" full><Input value={form.address_line2} onChange={set("address_line2")} data-testid="co-addr2" /></Field>
              <Field label="City"><Input value={form.city} onChange={set("city")} required data-testid="co-city" /></Field>
              <Field label="State / Region"><Input value={form.state} onChange={set("state")} data-testid="co-state" /></Field>
              <Field label="Postal code"><Input value={form.postal_code} onChange={set("postal_code")} required data-testid="co-postal" /></Field>
              <Field label="Country"><Input value={form.country} onChange={set("country")} required data-testid="co-country" /></Field>
            </div>
          </section>
          <section>
            <h2 className="font-display text-xl font-bold mb-4">Payment</h2>
            <div className="border border-zinc-200 rounded-md p-5 bg-zinc-50 text-sm">
              <div className="font-semibold mb-1">Stripe Checkout</div>
              <p className="text-zinc-600 leading-relaxed">You'll be redirected to Stripe to complete payment securely. <span className="text-zinc-900 font-medium">Test mode</span> — use card <span className="font-mono-tab">4242 4242 4242 4242</span> with any future expiry and CVC.</p>
            </div>
          </section>
        </div>

        <aside className="self-start lg:sticky lg:top-24">
          <div className="border border-zinc-200 bg-white rounded-md p-6">
            <div className="overline text-zinc-500 mb-4">Your order</div>
            <ul className="space-y-3 max-h-72 overflow-y-auto pr-2">
              {cart.items.map((item) => (
                <li key={item.product_id} className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-zinc-100 rounded-md overflow-hidden flex-shrink-0">
                    {item.image && <img src={item.image} className="w-full h-full object-cover" alt="" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate">{item.name}</div>
                    <div className="text-xs text-zinc-500 font-mono-tab">{item.quantity} × {money(item.price)}</div>
                  </div>
                  <div className="text-sm font-mono-tab">{money(item.line_total)}</div>
                </li>
              ))}
            </ul>
            <dl className="text-sm space-y-2 mt-6 pt-6 border-t border-zinc-200">
              <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd className="font-mono-tab">{money(cart.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-zinc-500">Tax</dt><dd className="font-mono-tab">{money(cart.tax)}</dd></div>
              <div className="flex justify-between"><dt className="text-zinc-500">Shipping</dt><dd className="font-mono-tab">{cart.shipping === 0 ? "Free" : money(cart.shipping)}</dd></div>
              <div className="flex justify-between border-t border-zinc-200 pt-3 mt-3 text-base font-semibold">
                <dt>Total</dt><dd className="font-mono-tab">{money(cart.total)}</dd>
              </div>
            </dl>
            <Button type="submit" disabled={loading || cart.items.length === 0} className="w-full mt-6 h-11 bg-zinc-900 hover:bg-zinc-800 rounded-md" data-testid="place-order-btn">
              {loading ? "Redirecting to Stripe…" : "Pay with Stripe"}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Field({ label, full, children }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <Label className="text-xs uppercase tracking-wider mb-2 block text-zinc-500">{label}</Label>
      {children}
    </div>
  );
}
