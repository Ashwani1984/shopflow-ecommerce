import { Link } from "react-router-dom";
import { Star, Heart } from "lucide-react";
import { money } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

export function ProductCard({ product, index = 0 }) {
  const { addToWishlist } = useCart();
  const { user } = useAuth();

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    await addToWishlist(product.id);
  };

  return (
    <Link
      to={`/product/${product.id}`}
      className="group block bg-white border border-zinc-200 card-hover rounded-md overflow-hidden"
      data-testid={`product-card-${product.id}`}
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <div className="aspect-[4/5] bg-zinc-100 relative overflow-hidden">
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full grid place-items-center text-zinc-300 text-xs">No image</div>
        )}
        {product.compare_at_price && product.compare_at_price > product.price && (
          <span className="absolute top-3 left-3 bg-zinc-900 text-white text-[10px] font-semibold px-2 py-1 tracking-wide" data-testid="sale-badge">SALE</span>
        )}
        {user && (
          <button
            onClick={handleWishlist}
            className="absolute top-3 right-3 h-8 w-8 grid place-items-center bg-white/90 backdrop-blur-sm border border-zinc-200 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            data-testid={`wishlist-toggle-${product.id}`}
          >
            <Heart className="w-4 h-4" />
          </button>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="overline text-zinc-400 mb-1">{product.category}</div>
            <h3 className="text-sm font-semibold text-zinc-900 truncate" data-testid={`product-name-${product.id}`}>{product.name}</h3>
          </div>
        </div>
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold font-mono-tab" data-testid={`product-price-${product.id}`}>{money(product.price)}</span>
            {product.compare_at_price && product.compare_at_price > product.price && (
              <span className="text-xs text-zinc-400 line-through font-mono-tab">{money(product.compare_at_price)}</span>
            )}
          </div>
          {product.rating > 0 && (
            <div className="flex items-center gap-1 text-xs text-zinc-500">
              <Star className="w-3.5 h-3.5 fill-zinc-900 text-zinc-900" />
              <span className="font-mono-tab">{Number(product.rating).toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
