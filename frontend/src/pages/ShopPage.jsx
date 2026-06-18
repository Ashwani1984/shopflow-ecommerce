import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "newest";
  const minPrice = params.get("min_price") || "";
  const maxPrice = params.get("max_price") || "";

  useEffect(() => { api.get("/categories").then(({ data }) => setCategories(data || [])); }, []);

  useEffect(() => {
    setLoading(true);
    const payload = { limit: 48, sort };
    if (q) payload.q = q;
    if (category) payload.category = category;
    if (minPrice) payload.min_price = Number(minPrice);
    if (maxPrice) payload.max_price = Number(maxPrice);
    api.get("/products", { params: payload }).then(({ data }) => {
      setProducts(data.items || []);
      setTotal(data.total || 0);
    }).finally(() => setLoading(false));
  }, [q, category, sort, minPrice, maxPrice]);

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-6 lg:px-10 py-12" data-testid="shop-page">
      <div className="flex items-end justify-between mb-10 flex-wrap gap-4">
        <div>
          <div className="overline text-zinc-500 mb-2">Shop</div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
            {category || "All products"}
          </h1>
          <p className="text-sm text-zinc-500 mt-2 font-mono-tab">{total} products</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={sort} onValueChange={(v) => setParam("sort", v)}>
            <SelectTrigger className="w-44 h-10 rounded-md" data-testid="sort-select">
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="price_asc">Price · low to high</SelectItem>
              <SelectItem value="price_desc">Price · high to low</SelectItem>
              <SelectItem value="rating">Top rated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-10">
        <aside className="lg:sticky lg:top-24 self-start">
          <div className="space-y-8">
            <div>
              <div className="overline text-zinc-500 mb-4">Search</div>
              <Input
                defaultValue={q}
                onKeyDown={(e) => { if (e.key === "Enter") setParam("q", e.currentTarget.value); }}
                placeholder="Try 'wallet'"
                className="h-10 rounded-md"
                data-testid="filter-search-input"
              />
            </div>
            <div>
              <div className="overline text-zinc-500 mb-4">Category</div>
              <div className="space-y-1">
                <button onClick={() => setParam("category", "")} className={`block text-left text-sm py-1 ${!category ? "text-zinc-900 font-semibold" : "text-zinc-500 hover:text-zinc-900"}`} data-testid="filter-cat-all">All</button>
                {categories.map((c) => (
                  <button key={c.id} onClick={() => setParam("category", c.name)} className={`block text-left text-sm py-1 ${category === c.name ? "text-zinc-900 font-semibold" : "text-zinc-500 hover:text-zinc-900"}`} data-testid={`filter-cat-${c.slug}`}>
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="overline text-zinc-500 mb-4">Price range</div>
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" placeholder="Min" defaultValue={minPrice} onBlur={(e) => setParam("min_price", e.target.value)} className="h-10 rounded-md" data-testid="filter-min-price" />
                <Input type="number" placeholder="Max" defaultValue={maxPrice} onBlur={(e) => setParam("max_price", e.target.value)} className="h-10 rounded-md" data-testid="filter-max-price" />
              </div>
              <Button variant="ghost" size="sm" className="mt-2 text-xs" onClick={() => { setParams({}); }} data-testid="filter-reset">Reset all filters</Button>
            </div>
          </div>
        </aside>

        <div>
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="aspect-[4/5] bg-zinc-100 rounded-md animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-zinc-200 rounded-md">
              <div className="overline text-zinc-400 mb-2">Nothing found</div>
              <div className="font-display text-2xl font-bold">Try a different search</div>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6" data-testid="products-grid">
              {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
