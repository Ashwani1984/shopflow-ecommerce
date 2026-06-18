import { useEffect, useState } from "react";
import { api, formatApiErrorDetail } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function AdminCategoriesPage() {
  const [cats, setCats] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", slug: "", description: "" });

  const load = () => api.get("/categories").then(({ data }) => setCats(data));
  useEffect(() => { load(); }, []);

  const create = async () => {
    try {
      await api.post("/categories", form);
      toast.success("Category created");
      setOpen(false);
      setForm({ name: "", slug: "", description: "" });
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const del = async (id) => {
    await api.delete(`/categories/${id}`);
    toast.success("Removed");
    load();
  };

  return (
    <div className="p-8 lg:p-10" data-testid="admin-categories-page">
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="overline text-zinc-500 mb-2">Catalog</div>
          <h1 className="font-display text-4xl font-bold tracking-tight">Categories</h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-zinc-900 hover:bg-zinc-800 rounded-md h-10" data-testid="new-category-btn"><Plus className="w-4 h-4 mr-2" /> New category</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New category</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs uppercase tracking-wider">Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })} className="mt-1.5 h-10" data-testid="cat-name" />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Slug</Label>
                <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="mt-1.5 h-10" data-testid="cat-slug" />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider">Description</Label>
                <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1.5 h-10" data-testid="cat-desc" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={create} className="bg-zinc-900 hover:bg-zinc-800" data-testid="cat-save">Create</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border border-zinc-200 bg-white rounded-md overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-xs text-zinc-500 border-b border-zinc-200">
            <tr>
              <th className="text-left px-5 py-3 font-medium">Name</th>
              <th className="text-left px-5 py-3 font-medium">Slug</th>
              <th className="text-left px-5 py-3 font-medium">Description</th>
              <th className="text-right px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {cats.map((c) => (
              <tr key={c.id} className="border-b border-zinc-100 hover:bg-zinc-50">
                <td className="px-5 py-3 font-semibold">{c.name}</td>
                <td className="px-5 py-3 text-zinc-600 font-mono-tab text-xs">{c.slug}</td>
                <td className="px-5 py-3 text-zinc-600">{c.description}</td>
                <td className="px-5 py-3 text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => del(c.id)} data-testid={`del-cat-${c.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
