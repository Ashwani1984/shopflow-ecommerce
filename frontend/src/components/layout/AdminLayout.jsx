import { Outlet, NavLink, Link, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingCart, Users, Tag, LogOut, ArrowLeft, FileText } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  const itemCls = ({ isActive }) =>
    `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
      isActive ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
    }`;

  return (
    <div className="min-h-screen bg-[#F9F9FB] grid grid-cols-[240px_1fr]" data-testid="admin-layout">
      <aside className="border-r border-zinc-200 bg-white sticky top-0 h-screen flex flex-col">
        <div className="px-5 py-5 border-b border-zinc-200">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-zinc-900 text-white grid place-items-center font-display font-bold text-sm">S</div>
            <span className="font-display font-bold text-base">Shopflow</span>
          </Link>
          <div className="overline text-zinc-400 mt-3 text-[10px]">Admin Console</div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          <NavLink to="/admin" end className={itemCls} data-testid="admin-nav-dashboard"><LayoutDashboard className="w-4 h-4" /> Dashboard</NavLink>
          <NavLink to="/admin/products" className={itemCls} data-testid="admin-nav-products"><Package className="w-4 h-4" /> Products</NavLink>
          <NavLink to="/admin/orders" className={itemCls} data-testid="admin-nav-orders"><ShoppingCart className="w-4 h-4" /> Orders</NavLink>
          <NavLink to="/admin/categories" className={itemCls} data-testid="admin-nav-categories"><Tag className="w-4 h-4" /> Categories</NavLink>
          <NavLink to="/admin/blog" className={itemCls} data-testid="admin-nav-blog"><FileText className="w-4 h-4" /> Journal</NavLink>
          <NavLink to="/admin/users" className={itemCls} data-testid="admin-nav-users"><Users className="w-4 h-4" /> Users</NavLink>
        </nav>
        <div className="p-4 border-t border-zinc-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-9 w-9 grid place-items-center rounded-full bg-zinc-900 text-white text-sm font-semibold">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">{user?.name}</div>
              <div className="text-xs text-zinc-500 capitalize">{user?.role}</div>
            </div>
            <ThemeToggle className="-mr-1" />
          </div>
          <button onClick={() => { logout(); nav("/"); }} className="w-full text-xs text-zinc-600 hover:text-zinc-900 flex items-center gap-2" data-testid="admin-logout">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
          <Link to="/" className="w-full mt-3 text-xs text-zinc-600 hover:text-zinc-900 flex items-center gap-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to storefront
          </Link>
        </div>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
