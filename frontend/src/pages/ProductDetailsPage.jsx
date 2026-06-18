import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Heart, ShoppingBag, Star, Minus, Plus, Truck, ShieldCheck, RotateCcw } from "lucide-react";
import { api, money, formatApiErrorDetail } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { ProductGallery } from "@/components/ProductGallery";
import { SEO } from "@/components/SEO";
import { toast } from "sonner";

export default function ProductDetailsPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [newRating, setNewRating] = useState(5);
  const [newTitle, setNewTitle] = useState("");
  const [newComment, setNewComment] = useState("");
  const { addToCart, addToWishlist } = useCart();
  const { user } = useAuth();

  useEffect(() => {
    api.get(`/products/${id}`).then(({ data }) => setProduct(data));
    api.get(`/products/${id}/reviews`).then(({ data }) => setReviews(data));
  }, [id]);

  if (!product) {
    return <div className="max-w-[1400px] mx-auto px-6 py-20 text-sm text-zinc-500">Loading…</div>;
  }

  const handleAdd = async () => {
    if (!user) {
      toast.error("Please sign in to add items to your cart.");
      return;
    }
    try {
      await addToCart(product.id, qty);
      toast.success(`${product.name} added to cart`);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const handleWishlist = async () => {
    if (!user) { toast.error("Please sign in first."); return; }
    await addToWishlist(product.id);
    toast.success("Added to wishlist");
  };

  const submitReview = async () => {
    if (!user) { toast.error("Please sign in to review."); return; }
    try {
      await api.post("/reviews", {
        product_id: product.id, rating: newRating, title: newTitle, comment: newComment,
      });
      const { data } = await api.get(`/products/${id}/reviews`);
      setReviews(data);
      setNewTitle(""); setNewComment(""); setNewRating(5);
      toast.success("Review submitted");
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-6 lg:px-10 py-12" data-testid="product-details-page">
      <div className="text-xs text-zinc-500 mb-8">
        <Link to="/" className="hover:text-zinc-900">Home</Link> <span className="mx-2">/</span>
        <Link to="/shop" className="hover:text-zinc-900">Shop</Link> <span className="mx-2">/</span>
        <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-zinc-900">{product.category}</Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
        <SEO title={product.name} description={product.description} image={product.images?.[0]} />
        {/* Gallery */}
        <div className="md:col-span-7">
          <ProductGallery images={product.images || []} alt={product.name} />
        </div>

        {/* Info */}
        <div className="md:col-span-5">
          <div className="md:sticky md:top-24">
            <div className="overline text-zinc-500 mb-3">{product.category}</div>
            <h1 className="font-display text-4xl lg:text-5xl font-bold tracking-tight leading-tight" data-testid="product-detail-name">{product.name}</h1>
            <div className="flex items-center gap-3 mt-4">
              {product.rating > 0 && (
                <div className="flex items-center gap-1 text-sm">
                  <Star className="w-4 h-4 fill-zinc-900 text-zinc-900" />
                  <span className="font-mono-tab">{Number(product.rating).toFixed(1)}</span>
                  <span className="text-zinc-400">·</span>
                  <span className="text-zinc-500">{product.review_count} reviews</span>
                </div>
              )}
            </div>

            <div className="mt-8 flex items-baseline gap-3">
              <div className="text-3xl lg:text-4xl font-display font-bold font-mono-tab" data-testid="product-detail-price">{money(product.price)}</div>
              {product.compare_at_price && product.compare_at_price > product.price && (
                <div className="text-base text-zinc-400 line-through font-mono-tab">{money(product.compare_at_price)}</div>
              )}
            </div>

            <p className="mt-6 text-sm text-zinc-600 leading-relaxed">{product.description}</p>

            <div className="mt-8 flex items-center gap-4">
              <div className="flex items-center border border-zinc-200 rounded-md">
                <button className="h-11 w-11 grid place-items-center hover:bg-zinc-50" onClick={() => setQty(Math.max(1, qty - 1))} data-testid="qty-decrease"><Minus className="w-4 h-4" /></button>
                <div className="w-12 text-center text-sm font-mono-tab" data-testid="qty-value">{qty}</div>
                <button className="h-11 w-11 grid place-items-center hover:bg-zinc-50" onClick={() => setQty(qty + 1)} data-testid="qty-increase"><Plus className="w-4 h-4" /></button>
              </div>
              <Button onClick={handleAdd} className="flex-1 h-11 bg-zinc-900 hover:bg-zinc-800 rounded-md" data-testid="add-to-cart-btn">
                <ShoppingBag className="w-4 h-4 mr-2" /> Add to cart
              </Button>
              <Button onClick={handleWishlist} variant="outline" size="icon" className="h-11 w-11 border-zinc-300 rounded-md" data-testid="add-wishlist-btn">
                <Heart className="w-4 h-4" />
              </Button>
            </div>

            <div className="mt-8 border-t border-zinc-200 pt-6 grid grid-cols-3 gap-4">
              {[
                { icon: Truck, label: "Free over ₹999" },
                { icon: ShieldCheck, label: "Authentic" },
                { icon: RotateCcw, label: "30-day returns" },
              ].map((b, i) => (
                <div key={i} className="flex flex-col items-start gap-2">
                  <b.icon className="w-4 h-4" />
                  <div className="text-xs text-zinc-600">{b.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-20">
        <Tabs defaultValue="details">
          <TabsList className="bg-transparent border-b border-zinc-200 rounded-none w-full justify-start h-auto p-0 gap-8">
            <TabsTrigger value="details" className="rounded-none data-[state=active]:border-b-2 data-[state=active]:border-zinc-900 data-[state=active]:shadow-none px-0 pb-3" data-testid="tab-details">Details</TabsTrigger>
            <TabsTrigger value="reviews" className="rounded-none data-[state=active]:border-b-2 data-[state=active]:border-zinc-900 data-[state=active]:shadow-none px-0 pb-3" data-testid="tab-reviews">Reviews ({reviews.length})</TabsTrigger>
            <TabsTrigger value="shipping" className="rounded-none data-[state=active]:border-b-2 data-[state=active]:border-zinc-900 data-[state=active]:shadow-none px-0 pb-3" data-testid="tab-shipping">Shipping</TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="py-8 max-w-3xl text-sm text-zinc-600 leading-relaxed">
            {product.description}
            <ul className="mt-6 grid grid-cols-2 gap-3">
              <li className="flex justify-between border-b border-zinc-100 py-2"><span className="text-zinc-500">Category</span><span className="font-medium">{product.category}</span></li>
              <li className="flex justify-between border-b border-zinc-100 py-2"><span className="text-zinc-500">Stock</span><span className="font-medium font-mono-tab">{product.stock}</span></li>
              <li className="flex justify-between border-b border-zinc-100 py-2"><span className="text-zinc-500">Rating</span><span className="font-medium font-mono-tab">{Number(product.rating).toFixed(1)} / 5</span></li>
              <li className="flex justify-between border-b border-zinc-100 py-2"><span className="text-zinc-500">Reviews</span><span className="font-medium font-mono-tab">{product.review_count}</span></li>
            </ul>
          </TabsContent>
          <TabsContent value="reviews" className="py-8 max-w-3xl">
            {reviews.length === 0 ? (
              <div className="text-sm text-zinc-500">No reviews yet. Be the first to share your experience.</div>
            ) : (
              <ul className="space-y-6">
                {reviews.map((r) => (
                  <li key={r.id} className="border-b border-zinc-100 pb-6">
                    <div className="flex items-center gap-2 mb-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? "fill-zinc-900 text-zinc-900" : "text-zinc-300"}`} />
                      ))}
                      <span className="text-xs text-zinc-500 ml-2">{r.user_name}</span>
                    </div>
                    {r.title && <div className="text-sm font-semibold">{r.title}</div>}
                    <p className="text-sm text-zinc-600 mt-1">{r.comment}</p>
                  </li>
                ))}
              </ul>
            )}

            {user && (
              <div className="mt-10 border-t border-zinc-200 pt-8">
                <h4 className="font-display text-xl font-bold mb-4">Write a review</h4>
                <div className="flex items-center gap-2 mb-4">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} onClick={() => setNewRating(n)} data-testid={`star-${n}`}>
                      <Star className={`w-6 h-6 ${n <= newRating ? "fill-zinc-900 text-zinc-900" : "text-zinc-300"}`} />
                    </button>
                  ))}
                </div>
                <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Title" className="w-full h-11 px-3 border border-zinc-200 rounded-md text-sm mb-3" data-testid="review-title-input" />
                <textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Share your experience…" rows={4} className="w-full px-3 py-2 border border-zinc-200 rounded-md text-sm" data-testid="review-comment-input" />
                <Button onClick={submitReview} className="mt-3 bg-zinc-900 hover:bg-zinc-800 rounded-md" data-testid="submit-review-btn">Submit review</Button>
              </div>
            )}
          </TabsContent>
          <TabsContent value="shipping" className="py-8 max-w-3xl text-sm text-zinc-600 leading-relaxed">
            We ship worldwide via carbon-neutral couriers. Free standard shipping on orders over $75. Most orders ship within 1-2 business days from our atelier in Lisbon.
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
