import { Link } from "react-router-dom";
import { X, Heart } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/api";
import { toast } from "sonner";

export default function WishlistPage() {
  const { wishlist, removeFromWishlist, addToCart } = useCart();
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-6 py-24 text-center" data-testid="wishlist-anon">
        <Heart className="w-10 h-10 mx-auto mb-6 text-zinc-300" />
        <h1 className="font-display text-3xl font-bold">Sign in for wishlist</h1>
        <Link to="/login"><Button className="mt-6 bg-zinc-900 hover:bg-zinc-800 rounded-md">Sign in</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-12" data-testid="wishlist-page">
      <div className="overline text-zinc-500 mb-2">Saved</div>
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">Your wishlist</h1>

      {wishlist.items.length === 0 ? (
        <div className="border border-dashed border-zinc-200 rounded-md py-20 text-center mt-10">
          <Heart className="w-8 h-8 mx-auto mb-4 text-zinc-300" />
          <div className="text-sm text-zinc-500">No saved items yet.</div>
          <Link to="/shop"><Button className="mt-6 bg-zinc-900 hover:bg-zinc-800 rounded-md" data-testid="wishlist-shop-btn">Discover products</Button></Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
          {wishlist.items.map((p) => (
            <div key={p.id} className="border border-zinc-200 bg-white rounded-md overflow-hidden" data-testid={`wishlist-item-${p.id}`}>
              <Link to={`/product/${p.id}`} className="block aspect-[4/5] bg-zinc-100 relative">
                {p.images?.[0] && <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />}
              </Link>
              <div className="p-4">
                <div className="overline text-zinc-400 mb-1">{p.category}</div>
                <Link to={`/product/${p.id}`} className="text-sm font-semibold hover:text-[#002FA7]">{p.name}</Link>
                <div className="font-mono-tab text-base font-semibold mt-2">{money(p.price)}</div>
                <div className="flex items-center gap-2 mt-4">
                  <Button onClick={async () => { await addToCart(p.id, 1); toast.success("Added to cart"); }} className="flex-1 bg-zinc-900 hover:bg-zinc-800 rounded-md h-9 text-xs" data-testid={`wl-add-cart-${p.id}`}>Add to cart</Button>
                  <Button onClick={() => removeFromWishlist(p.id)} variant="outline" size="icon" className="h-9 w-9 border-zinc-300 rounded-md" data-testid={`wl-remove-${p.id}`}><X className="w-4 h-4" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
