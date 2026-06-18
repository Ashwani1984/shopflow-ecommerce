import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-white mt-24" data-testid="site-footer">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-10 py-16 grid grid-cols-2 md:grid-cols-4 gap-10">
        <div className="col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 bg-zinc-900 text-white grid place-items-center font-display font-bold text-sm">S</div>
            <span className="font-display font-bold text-lg">Shopflow</span>
          </div>
          <p className="text-sm text-zinc-500 max-w-sm leading-relaxed">
            An operating system for modern commerce. Built to make beautiful storefronts and powerful operations effortless.
          </p>
        </div>

        <div>
          <div className="overline text-zinc-400 mb-4">Shop</div>
          <ul className="space-y-2 text-sm">
            <li><Link to="/shop" className="text-zinc-600 hover:text-zinc-900">All Products</Link></li>
            <li><Link to="/shop?category=Home" className="text-zinc-600 hover:text-zinc-900">Home</Link></li>
            <li><Link to="/shop?category=Apparel" className="text-zinc-600 hover:text-zinc-900">Apparel</Link></li>
            <li><Link to="/shop?category=Tech" className="text-zinc-600 hover:text-zinc-900">Tech</Link></li>
            <li><Link to="/blog" className="text-zinc-600 hover:text-zinc-900">Journal</Link></li>
          </ul>
        </div>

        <div>
          <div className="overline text-zinc-400 mb-4">Account</div>
          <ul className="space-y-2 text-sm">
            <li><Link to="/login" className="text-zinc-600 hover:text-zinc-900">Sign in</Link></li>
            <li><Link to="/register" className="text-zinc-600 hover:text-zinc-900">Create account</Link></li>
            <li><Link to="/orders" className="text-zinc-600 hover:text-zinc-900">Orders</Link></li>
            <li><Link to="/wishlist" className="text-zinc-600 hover:text-zinc-900">Wishlist</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-zinc-200">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-10 py-6 flex items-center justify-between text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} Shopflow. All rights reserved.</span>
          <span className="font-mono-tab">v1.0.0 · enterprise grade</span>
        </div>
      </div>
    </footer>
  );
}
