import { useEffect, useState } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

const empty = { title: "", slug: "", excerpt: "", content: "", cover_image: "", tags: [], published: true };

export default function AdminBlogPage() {
  const [posts, setPosts] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);

  const load = () => api.get("/admin/blog").then(({ data }) => setPosts(data));
  useEffect(() => { load(); }, []);

  const startCreate = () => { setEditing(null); setForm(empty); setOpen(true); };
  const startEdit = (p) => {
    setEditing(p);
    setForm({
      title: p.title, slug: p.slug, excerpt: p.excerpt, content: p.content,
      cover_image: p.cover_image || "", tags: p.tags || [], published: !!p.published,
    });
    setOpen(true);
  };

  const save = async () => {
    try {
      const payload = { ...form, tags: typeof form.tags === "string" ? form.tags.split(",").map((t) => t.trim()).filter(Boolean) : form.tags };
      if (editing) await api.put(`/admin/blog/${editing.id}`, payload);
      else await api.post("/admin/blog", payload);
      toast.success(editing ? "Post updated" : "Post created");
      setOpen(false);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const del = async (p) => {
    if (!confirm(`Delete "${p.title}"?`)) return;
    await api.delete(`/admin/blog/${p.id}`);
    toast.success("Removed");
    load();
  };

  return (
    <div className="p-8 lg:p-10" data-testid="admin-blog-page">
      <div className="flex items-end justify-between mb-8 gap-4 flex-wrap">
        <div>
          <div className="overline text-zinc-500 mb-2">Content</div>
          <h1 className="font-display text-4xl font-bold tracking-tight">Journal</h1>
          <p className="text-sm text-zinc-500 mt-2">{posts.length} posts</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={startCreate} className="bg-zinc-900 hover:bg-zinc-800 rounded-md h-10" data-testid="admin-new-post-btn">
              <Plus className="w-4 h-4 mr-2" /> New post
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editing ? "Edit post" : "New post"}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs uppercase tracking-wider">Title</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1.5 h-10" data-testid="post-title" />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Slug (optional)</Label>
                <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="mt-1.5 h-10" data-testid="post-slug" />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Excerpt</Label>
                <Input value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} className="mt-1.5 h-10" data-testid="post-excerpt" />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Cover image URL</Label>
                <Input value={form.cover_image} onChange={(e) => setForm({ ...form, cover_image: e.target.value })} className="mt-1.5 h-10" data-testid="post-cover" />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Tags (comma separated)</Label>
                <Input value={Array.isArray(form.tags) ? form.tags.join(", ") : form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="mt-1.5 h-10" data-testid="post-tags" />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Content</Label>
                <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={10} className="mt-1.5 w-full px-3 py-2 border border-zinc-200 rounded-md text-sm" data-testid="post-content" />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="pub" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
                <Label htmlFor="pub" className="text-sm">Published</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={save} className="bg-zinc-900 hover:bg-zinc-800" data-testid="post-save">{editing ? "Save" : "Create"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border border-zinc-200 bg-white rounded-md overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-xs text-zinc-500 border-b border-zinc-200">
            <tr>
              <th className="text-left px-5 py-3 font-medium">Title</th>
              <th className="text-left px-5 py-3 font-medium">Slug</th>
              <th className="text-left px-5 py-3 font-medium">Status</th>
              <th className="text-right px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p.id} className="border-b border-zinc-100 hover:bg-zinc-50" data-testid={`admin-post-row-${p.id}`}>
                <td className="px-5 py-3 font-semibold">{p.title}</td>
                <td className="px-5 py-3 text-zinc-600 font-mono-tab text-xs">{p.slug}</td>
                <td className="px-5 py-3 text-xs">{p.published ? "Published" : "Draft"}</td>
                <td className="px-5 py-3 text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startEdit(p)} data-testid={`edit-post-${p.id}`}><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => del(p)} data-testid={`del-post-${p.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
