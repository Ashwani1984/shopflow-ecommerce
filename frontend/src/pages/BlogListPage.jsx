import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { SEO } from "@/components/SEO";

export default function BlogListPage() {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    api.get("/blog").then(({ data }) => setPosts(data));
  }, []);

  return (
    <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-12" data-testid="blog-list-page">
      <SEO title="Journal" description="Notes on craft, care, and considered living from the Shopflow team." />
      <div className="overline text-zinc-500 mb-2">Journal</div>
      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">Stories, guides, and small obsessions.</h1>
      <p className="text-sm text-zinc-500 mt-3 max-w-xl">Notes on craft, care, and considered living from our makers and editors.</p>

      {posts.length === 0 ? (
        <div className="border border-dashed border-zinc-200 rounded-md py-20 text-center mt-10 text-sm text-zinc-500">No posts yet.</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-12">
          {posts.map((p) => (
            <Link key={p.id} to={`/blog/${p.slug}`} className="group border border-zinc-200 bg-white rounded-md overflow-hidden card-hover" data-testid={`blog-card-${p.slug}`}>
              {p.cover_image && (
                <div className="aspect-[16/10] bg-zinc-100 overflow-hidden">
                  <img src={p.cover_image} alt={p.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
              )}
              <div className="p-5">
                <div className="overline text-zinc-400 mb-2">{(p.tags || [])[0] || "Journal"}</div>
                <h3 className="font-display text-xl font-bold leading-tight">{p.title}</h3>
                <p className="text-sm text-zinc-500 mt-3 leading-relaxed line-clamp-2">{p.excerpt}</p>
                <div className="text-xs text-zinc-400 mt-4 font-mono-tab">{new Date(p.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} · {p.author_name}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
