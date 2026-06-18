import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, X, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/api";

export default function CartPage() {
  const { cart, updateCart, removeFromCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-6 py-24 text-center" data-testid="cart-empty-anon">
        <ShoppingBag className="w-10 h-10 mx-auto mb-6 text-zinc-300" />
        <h1 className="font-display text-3xl font-bold">Sign in to view your cart</h1>
        <p className="text-sm text-zinc-500 mt-3">Your cart is tied to your account so it travels with you.</p>
        <Link to="/login"><Button className="mt-6 bg-zinc-900 hover:bg-zinc-800 rounded-md">Sign in</Button></Link>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="max-w-md mx-auto px-6 py-24 text-center" data-testid="cart-empty">
        <ShoppingBag className="w-10 h-10 mx-auto mb-6 text-zinc-300" />
        <h1 className="font-display text-3xl font-bold">Your cart is empty</h1>
        <p className="text-sm text-zinc-500 mt-3">Add a few thoughtfully made things.</p>
        <Link to="/shop"><Button className="mt-6 bg-zinc-900 hover:bg-zinc-800 rounded-md" data-testid="empty-cart-shop-btn">Browse the shop</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-12" data-testid="cart-page">
      <div className="overline text-zinc-500 mb-2">Bag</div>
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">Your cart</h1>
      <p className="text-sm text-zinc-500 mt-2 font-mono-tab">{cart.items.length} {cart.items.length === 1 ? "item" : "items"}</p>

      <div className="grid lg:grid-cols-[1fr_360px] gap-10 mt-10">
        <div className="border-t border-zinc-200">
          {cart.items.map((item) => (
            <div key={item.product_id} className="grid grid-cols-[100px_1fr_auto] gap-6 py-6 border-b border-zinc-200" data-testid={`cart-item-${item.product_id}`}>
              <Link to={`/product/${item.product_id}`} className="aspect-square bg-zinc-100 rounded-md overflow-hidden">
                {item.image && <img src={item.image} alt={item.name} className="w-full h-full object-cover" />}
              </Link>
              <div>
                <Link to={`/product/${item.product_id}`} className="text-sm font-semibold hover:text-[#002FA7]">{item.name}</Link>
                <div className="text-xs text-zinc-500 mt-1 font-mono-tab">{money(item.price)} each</div>
                <div className="mt-4 flex items-center gap-3">
                  <div className="flex items-center border border-zinc-200 rounded-md">
                    <button onClick={() => updateCart(item.product_id, item.quantity - 1)} className="h-8 w-8 grid place-items-center hover:bg-zinc-50" data-testid={`dec-${item.product_id}`}><Minus className="w-3 h-3" /></button>
                    <div className="w-8 text-center text-sm font-mono-tab">{item.quantity}</div>
                    <button onClick={() => updateCart(item.product_id, item.quantity + 1)} className="h-8 w-8 grid place-items-center hover:bg-zinc-50" data-testid={`inc-${item.product_id}`}><Plus className="w-3 h-3" /></button>
                  </div>
                  <button onClick={() => removeFromCart(item.product_id)} className="text-xs text-zinc-500 hover:text-red-600 flex items-center gap-1" data-testid={`remove-${item.product_id}`}>
                    <X className="w-3 h-3" /> Remove
                  </button>
                </div>
              </div>
              <div className="text-sm font-semibold font-mono-tab" data-testid={`line-total-${item.product_id}`}>{money(item.line_total)}</div>
            </div>
          ))}
        </div>

        <aside className="self-start lg:sticky lg:top-24">
          <div className="border border-zinc-200 bg-white rounded-md p-6">
            <div className="overline text-zinc-500 mb-4">Order summary</div>
            <dl className="text-sm space-y-3">
              <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd className="font-mono-tab" data-testid="summary-subtotal">{money(cart.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-zinc-500">Tax</dt><dd className="font-mono-tab">{money(cart.tax)}</dd></div>
              <div className="flex justify-between"><dt className="text-zinc-500">Shipping</dt><dd className="font-mono-tab">{cart.shipping === 0 ? "Free" : money(cart.shipping)}</dd></div>
              <div className="flex justify-between border-t border-zinc-200 pt-3 mt-3 text-base font-semibold">
                <dt>Total</dt><dd className="font-mono-tab" data-testid="summary-total">{money(cart.total)}</dd>
              </div>
            </dl>
            <Button onClick={() => navigate("/checkout")} className="w-full mt-6 h-11 bg-zinc-900 hover:bg-zinc-800 rounded-md" data-testid="checkout-btn">
              Continue to checkout
            </Button>
            <p className="text-xs text-zinc-500 mt-3 text-center">Free shipping on orders over ₹999.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
