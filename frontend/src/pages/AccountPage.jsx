import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";

export default function AccountPage() {
  const { user, logout } = useAuth();
  const { count, wlCount } = useCart();
  if (!user) return null;

  return (
    <div className="max-w-[1100px] mx-auto px-6 lg:px-10 py-12" data-testid="account-page">
      <div className="overline text-zinc-500 mb-2">Account</div>
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">Hello, {user.name}</h1>
      <p className="text-sm text-zinc-500 mt-2">{user.email}</p>

      <div className="grid md:grid-cols-3 gap-4 mt-10">
        <Card title="Orders" value={count >= 0 ? "View" : "—"} sub="Your purchase history" to="/orders" testid="account-orders" />
        <Card title="Wishlist" value={String(wlCount)} sub="Saved items" to="/wishlist" testid="account-wishlist" />
        <Card title="Cart" value={String(count)} sub="Items in your bag" to="/cart" testid="account-cart" />
      </div>

      <div className="mt-10 border border-zinc-200 bg-white rounded-md p-6">
        <div className="overline text-zinc-500 mb-4">Profile</div>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div><div className="text-zinc-500 text-xs">Name</div><div className="font-medium">{user.name}</div></div>
          <div><div className="text-zinc-500 text-xs">Email</div><div className="font-medium">{user.email}</div></div>
          <div><div className="text-zinc-500 text-xs">Role</div><div className="font-medium capitalize">{user.role}</div></div>
        </div>
        <Button onClick={logout} variant="outline" className="mt-6 border-zinc-300 rounded-md" data-testid="account-logout-btn">Sign out</Button>
      </div>
    </div>
  );
}

function Card({ title, value, sub, to, testid }) {
  return (
    <Link to={to} className="block border border-zinc-200 bg-white rounded-md p-6 card-hover" data-testid={testid}>
      <div className="overline text-zinc-500 mb-3">{title}</div>
      <div className="text-3xl font-display font-bold font-mono-tab">{value}</div>
      <div className="text-xs text-zinc-500 mt-2">{sub}</div>
    </Link>
  );
}
