import { Link, NavLink, useNavigate } from "react-router-dom";
import { ShoppingBag, Heart, User, Search, LogOut, LayoutDashboard, Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Header() {
  const { user, logout } = useAuth();
  const { count, wlCount } = useCart();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const isAdmin = user && ["admin", "superadmin", "manager"].includes(user.role);

  const onSearch = (e) => {
    e.preventDefault();
    navigate(`/shop${q ? `?q=${encodeURIComponent(q)}` : ""}`);
  };

  const navLinkCls = ({ isActive }) =>
    `text-sm transition-colors duration-200 ${isActive ? "text-zinc-900" : "text-zinc-500 hover:text-zinc-900"}`;

  return (
    <header className="glass-header sticky top-0 z-50" data-testid="site-header">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-6">
        <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
          <div className="w-7 h-7 bg-zinc-900 text-white grid place-items-center font-display font-bold text-sm">S</div>
          <span className="font-display font-bold text-lg tracking-tight">Shopflow</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-8">
          <NavLink to="/" end className={navLinkCls} data-testid="nav-home">Home</NavLink>
          <NavLink to="/shop" className={navLinkCls} data-testid="nav-shop">Shop</NavLink>
          <NavLink to="/shop?category=Home" className={navLinkCls} data-testid="nav-home-cat">Home Goods</NavLink>
          <NavLink to="/shop?category=Apparel" className={navLinkCls} data-testid="nav-apparel">Apparel</NavLink>
          <NavLink to="/shop?category=Tech" className={navLinkCls} data-testid="nav-tech">Tech</NavLink>
          <NavLink to="/blog" className={navLinkCls} data-testid="nav-blog">Journal</NavLink>
        </nav>

        <div className="flex items-center gap-2">
          <form onSubmit={onSearch} className="hidden md:flex items-center gap-2 px-3 h-9 border border-zinc-200 bg-white/80 rounded-md w-56">
            <Search className="w-4 h-4 text-zinc-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products"
              className="bg-transparent outline-none text-sm flex-1 placeholder:text-zinc-400"
              data-testid="search-input"
            />
          </form>

          <Link to="/wishlist" className="relative p-2 hover:bg-zinc-100 rounded-md" data-testid="wishlist-icon">
            <Heart className="w-5 h-5" />
            {wlCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-[#002FA7] text-white text-[10px] font-semibold h-4 min-w-4 px-1 rounded-full grid place-items-center">{wlCount}</span>
            )}
          </Link>
          <Link to="/cart" className="relative p-2 hover:bg-zinc-100 rounded-md" data-testid="cart-icon">
            <ShoppingBag className="w-5 h-5" />
            {count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-zinc-900 text-white text-[10px] font-semibold h-4 min-w-4 px-1 rounded-full grid place-items-center" data-testid="cart-count">{count}</span>
            )}
          </Link>
          <ThemeToggle />

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="ml-1 h-9 w-9 grid place-items-center rounded-full bg-zinc-900 text-white text-sm font-semibold" data-testid="user-menu-trigger">
                  {(user.name || user.email || "U").charAt(0).toUpperCase()}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="text-sm font-semibold leading-none">{user.name}</div>
                  <div className="text-xs text-zinc-500 mt-1">{user.email}</div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/account" data-testid="menu-account"><User className="w-4 h-4 mr-2" />My Account</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/orders" data-testid="menu-orders"><ShoppingBag className="w-4 h-4 mr-2" />Orders</Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin" data-testid="menu-admin"><LayoutDashboard className="w-4 h-4 mr-2" />Admin Dashboard</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} data-testid="menu-logout">
                  <LogOut className="w-4 h-4 mr-2" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden md:flex items-center gap-2 ml-1">
              <Link to="/login"><Button variant="ghost" size="sm" data-testid="header-login">Sign in</Button></Link>
              <Link to="/register"><Button size="sm" className="bg-zinc-900 hover:bg-zinc-800" data-testid="header-register">Create account</Button></Link>
            </div>
          )}

          <button className="lg:hidden p-2" onClick={() => setOpen(!open)} data-testid="mobile-menu-toggle">
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-zinc-200 bg-white">
          <div className="px-6 py-4 flex flex-col gap-3">
            <NavLink to="/" onClick={() => setOpen(false)} className="text-sm">Home</NavLink>
            <NavLink to="/shop" onClick={() => setOpen(false)} className="text-sm">Shop</NavLink>
            <NavLink to="/cart" onClick={() => setOpen(false)} className="text-sm">Cart ({count})</NavLink>
            {!user && (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="text-sm">Sign in</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="text-sm">Create account</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
