import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { SEO } from "@/components/SEO";

export default function BlogDetailPage() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);

  useEffect(() => {
    api.get(`/blog/${slug}`).then(({ data }) => setPost(data));
  }, [slug]);

  if (!post) return <div className="max-w-3xl mx-auto px-6 py-20 text-sm text-zinc-500">Loading…</div>;

  return (
    <div className="max-w-[820px] mx-auto px-6 py-16" data-testid="blog-detail-page">
      <SEO title={post.title} description={post.excerpt} image={post.cover_image} />
      <Link to="/blog" className="overline text-zinc-500 hover:text-zinc-900">← Journal</Link>
      <div className="overline text-zinc-400 mt-6 mb-3">{(post.tags || [])[0] || "Journal"}</div>
      <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05]">{post.title}</h1>
      <div className="text-sm text-zinc-500 mt-4 font-mono-tab">
        {new Date(post.created_at).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })} · {post.author_name}
      </div>
      {post.cover_image && (
        <div className="aspect-[16/9] bg-zinc-100 rounded-md overflow-hidden mt-10">
          <img src={post.cover_image} alt={post.title} className="w-full h-full object-cover" />
        </div>
      )}
      <article className="prose prose-zinc max-w-none mt-10 text-zinc-700 leading-relaxed whitespace-pre-line text-base">
        {post.content}
      </article>
    </div>
  );
}
