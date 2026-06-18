import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Truck, ShieldCheck, RotateCcw, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { SEO } from "@/components/SEO";

const fadeUp = {
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-50px" },
  transition: { duration: 0.5, ease: "easeOut" },
};

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    api.get("/products", { params: { featured: true, limit: 8 } }).then(({ data }) => setFeatured(data.items || []));
    api.get("/categories").then(({ data }) => setCategories(data || []));
  }, []);

  return (
    <div data-testid="home-page">
      <SEO title="Objects for the considered life" description="A curated commerce platform for serious operators. Storefront, payments, fulfilment, and dashboards built into a single elegant system." />
      {/* HERO — bento grid */}
      <section className="relative max-w-[1400px] mx-auto px-6 lg:px-10 pt-12 lg:pt-20 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8">
          {/* Left: Headline */}
          <motion.div {...fadeUp} className="md:col-span-7 flex flex-col justify-between">
            <div>
              <div className="overline text-zinc-500 mb-6 flex items-center gap-3">
                <span className="w-1.5 h-1.5 bg-[#002FA7] inline-block" />
                Spring 2026 Collection
              </div>
              <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-bold tracking-tight leading-[0.95] text-zinc-900">
                Objects for the<br />
                <span className="italic font-medium">considered</span> life.
              </h1>
              <p className="mt-8 text-base sm:text-lg text-zinc-600 max-w-xl leading-relaxed">
                A curated commerce platform for serious operators. Storefront, payments, fulfilment, and dashboards — built into a single, elegant system.
              </p>
              <div className="mt-10 flex items-center gap-3">
                <Link to="/shop"><Button size="lg" className="bg-zinc-900 hover:bg-zinc-800 rounded-md h-12 px-7" data-testid="hero-shop-cta">
                  Browse the shop <ArrowUpRight className="w-4 h-4 ml-1" />
                </Button></Link>
                <Link to="/register"><Button size="lg" variant="outline" className="rounded-md h-12 px-7 border-zinc-300" data-testid="hero-register-cta">
                  Create account
                </Button></Link>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-12 pt-12 border-t border-zinc-200">
              <div>
                <div className="text-3xl font-display font-bold font-mono-tab">12k+</div>
                <div className="text-xs text-zinc-500 mt-1">Operators</div>
              </div>
              <div>
                <div className="text-3xl font-display font-bold font-mono-tab">$248M</div>
                <div className="text-xs text-zinc-500 mt-1">GMV processed</div>
              </div>
              <div>
                <div className="text-3xl font-display font-bold font-mono-tab">99.99%</div>
                <div className="text-xs text-zinc-500 mt-1">Uptime</div>
              </div>
            </div>
          </motion.div>

          {/* Right: image stack */}
          <div className="md:col-span-5 grid grid-rows-5 gap-4 min-h-[520px]">
            <motion.div {...fadeUp} className="row-span-3 relative overflow-hidden bg-zinc-100 rounded-md grain">
              <img
                src="https://images.pexels.com/photos/14973938/pexels-photo-14973938.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
                alt="Featured product"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-sm border border-white/40 p-4 rounded-md">
                <div className="overline text-zinc-500 mb-1">Featured</div>
                <div className="text-sm font-semibold">Atelier Ceramic Vase</div>
                <div className="text-xs text-zinc-500 mt-1">Hand-thrown in Portugal</div>
              </div>
            </motion.div>
            <motion.div {...fadeUp} transition={{ delay: 0.1 }} className="row-span-2 grid grid-cols-2 gap-4">
              <div className="bg-white border border-zinc-200 rounded-md p-5 flex flex-col justify-between">
                <Sparkles className="w-5 h-5" />
                <div>
                  <div className="text-2xl font-display font-bold font-mono-tab">4.9</div>
                  <div className="text-xs text-zinc-500 mt-1">Avg. rating</div>
                </div>
              </div>
              <div className="bg-zinc-900 text-white rounded-md p-5 flex flex-col justify-between relative overflow-hidden">
                <div className="overline text-zinc-400">Free shipping</div>
                <div>
                  <div className="text-2xl font-display font-bold font-mono-tab">₹999+</div>
                  <div className="text-xs text-zinc-400 mt-1">Orders over nine ninety-nine</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="border-y border-zinc-200 bg-white">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-10 grid grid-cols-2 md:grid-cols-4 divide-x divide-zinc-200">
          {[
            { icon: Truck, label: "Free shipping over ₹999", sub: "Carbon-neutral courier" },
            { icon: ShieldCheck, label: "Authentic & verified", sub: "From the source, always" },
            { icon: RotateCcw, label: "30-day returns", sub: "No questions asked" },
            { icon: Sparkles, label: "Curated, not crammed", sub: "Quality over quantity" },
          ].map((t, i) => (
            <div key={i} className="px-6 py-6 flex items-start gap-3">
              <t.icon className="w-4 h-4 mt-0.5 text-zinc-900" />
              <div>
                <div className="text-sm font-semibold">{t.label}</div>
                <div className="text-xs text-zinc-500 mt-0.5">{t.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="max-w-[1400px] mx-auto px-6 lg:px-10 pt-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <div className="overline text-zinc-500 mb-2">01 — Categories</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Shop by department</h2>
          </div>
          <Link to="/shop" className="text-sm text-zinc-900 hover:text-[#002FA7] flex items-center gap-1" data-testid="all-categories-link">
            View all <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {categories.map((c, i) => (
            <Link
              key={c.id}
              to={`/shop?category=${encodeURIComponent(c.name)}`}
              className="group relative aspect-[4/3] bg-zinc-100 border border-zinc-200 rounded-md overflow-hidden card-hover"
              data-testid={`category-card-${c.slug}`}
            >
              <div className="absolute inset-0 grid place-items-center">
                <div className="text-center">
                  <div className="overline text-zinc-400 mb-2">0{i + 1}</div>
                  <div className="font-display font-bold text-2xl">{c.name}</div>
                  <div className="text-xs text-zinc-500 mt-2 max-w-[180px] mx-auto">{c.description}</div>
                </div>
              </div>
              <div className="absolute bottom-3 right-3 h-8 w-8 grid place-items-center bg-white border border-zinc-200 rounded-full">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="max-w-[1400px] mx-auto px-6 lg:px-10 pt-24">
        <div className="flex items-end justify-between mb-10">
          <div>
            <div className="overline text-zinc-500 mb-2">02 — Featured</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">This season's picks</h2>
          </div>
          <Link to="/shop" className="text-sm text-zinc-900 hover:text-[#002FA7] flex items-center gap-1" data-testid="all-products-link">
            Shop all <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {featured.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} />
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-[1400px] mx-auto px-6 lg:px-10 mt-24">
        <div className="relative bg-zinc-900 text-white rounded-md overflow-hidden p-10 lg:p-16 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <div className="overline text-zinc-400 mb-4">For operators</div>
            <h3 className="font-display text-3xl lg:text-5xl font-bold tracking-tight leading-tight">
              The dashboard you<br />actually want to open.
            </h3>
            <p className="mt-6 text-zinc-300 max-w-md text-base leading-relaxed">
              Real-time revenue, conversion analytics, inventory signals — all in a clean, distraction-free workspace.
            </p>
            <div className="mt-8 flex gap-3">
              <Link to="/login"><Button size="lg" className="bg-white text-zinc-900 hover:bg-zinc-100 rounded-md h-12 px-7" data-testid="cta-admin-login">
                Admin sign in
              </Button></Link>
            </div>
          </div>
          <div className="hidden lg:block bg-zinc-800 rounded-md p-6 border border-zinc-700">
            <div className="flex items-center justify-between mb-6">
              <div className="overline text-zinc-400">Revenue · last 14 days</div>
              <span className="text-xs text-emerald-400 font-mono-tab">+24.6%</span>
            </div>
            <div className="text-5xl font-display font-bold font-mono-tab">$48,210</div>
            <div className="flex items-end gap-1 mt-8 h-24">
              {[40, 55, 35, 62, 48, 70, 65, 80, 72, 90, 85, 95, 88, 100].map((h, i) => (
                <div key={i} className="flex-1 bg-white/80 rounded-sm" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
