import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, Download } from "lucide-react";
import { toast } from "sonner";
import { ImageUploader } from "@/components/ImageUploader";
import { api, formatApiErrorDetail, money, API_BASE } from "@/lib/api";

const empty = {
  name: "", description: "", price: 0, compare_at_price: null,
  category: "", images: [], stock: 0, featured: false, rating: 0, review_count: 0,
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [filter, setFilter] = useState("");

  const load = () =>
    api.get("/products", { params: { limit: 100, q: filter } }).then(({ data }) => setProducts(data.items || []));

  useEffect(() => { load(); }, [filter]);
  useEffect(() => { api.get("/categories").then(({ data }) => setCategories(data)); }, []);

  const startCreate = () => { setEditing(null); setForm(empty); setOpen(true); };
  const startEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name, description: p.description, price: p.price,
      compare_at_price: p.compare_at_price, category: p.category,
      images: p.images?.length ? p.images : [], stock: p.stock,
      featured: !!p.featured, rating: p.rating || 0, review_count: p.review_count || 0,
    });
    setOpen(true);
  };

  const save = async () => {
    try {
      const payload = { ...form, price: Number(form.price), stock: Number(form.stock), images: (form.images || []).filter(Boolean), compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null };
      if (editing) await api.put(`/products/${editing.id}`, payload);
      else await api.post("/products", payload);
      toast.success(editing ? "Product updated" : "Product created");
      setOpen(false);
      load();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  const del = async (p) => {
    if (!confirm(`Delete ${p.name}?`)) return;
    await api.delete(`/products/${p.id}`);
    toast.success("Deleted");
    load();
  };

  return (
    <div className="p-8 lg:p-10" data-testid="admin-products-page">
      <div className="flex items-end justify-between mb-8 gap-4 flex-wrap">
        <div>
          <div className="overline text-zinc-500 mb-2">Catalog</div>
          <h1 className="font-display text-4xl font-bold tracking-tight">Products</h1>
        </div>
        <div className="flex items-center gap-3">
          <a href={`${API_BASE}/admin/products/export.csv`} target="_blank" rel="noreferrer">
            <Button variant="outline" className="rounded-md border-zinc-300 h-10" data-testid="export-products-csv">
              <Download className="w-4 h-4 mr-2" /> Export
            </Button>
          </a>
          <Input placeholder="Search…" value={filter} onChange={(e) => setFilter(e.target.value)} className="w-56 h-10 rounded-md" data-testid="admin-products-search" />
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={startCreate} className="bg-zinc-900 hover:bg-zinc-800 rounded-md h-10" data-testid="admin-new-product-btn">
                <Plus className="w-4 h-4 mr-2" /> New product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editing ? "Edit product" : "Create product"}</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label className="text-xs uppercase tracking-wider">Name</Label>
                  <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5 h-10" data-testid="form-name" />
                </div>
                <div className="col-span-2">
                  <Label className="text-xs uppercase tracking-wider">Description</Label>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="mt-1.5 w-full px-3 py-2 border border-zinc-200 rounded-md text-sm" data-testid="form-desc" />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider">Price ($)</Label>
                  <Input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1.5 h-10" data-testid="form-price" />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider">Compare at</Label>
                  <Input type="number" step="0.01" value={form.compare_at_price || ""} onChange={(e) => setForm({ ...form, compare_at_price: e.target.value })} className="mt-1.5 h-10" />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider">Stock</Label>
                  <Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="mt-1.5 h-10" data-testid="form-stock" />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider">Category</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                    <SelectTrigger className="mt-1.5 h-10" data-testid="form-category"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Label className="text-xs uppercase tracking-wider">Images</Label>
                  <div className="mt-1.5">
                    <ImageUploader value={form.images || []} onChange={(imgs) => setForm({ ...form, images: imgs })} />
                  </div>
                </div>
                <div className="col-span-2 flex items-center gap-2">
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} id="featured" />
                  <Label htmlFor="featured" className="text-sm">Featured on homepage</Label>
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={save} className="bg-zinc-900 hover:bg-zinc-800" data-testid="form-save">{editing ? "Save" : "Create"}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="border border-zinc-200 bg-white rounded-md overflow-hidden">
        <table className="w-full text-sm">
          <thead className="text-xs text-zinc-500 border-b border-zinc-200">
            <tr>
              <th className="text-left px-5 py-3 font-medium">Product</th>
              <th className="text-left px-5 py-3 font-medium">Category</th>
              <th className="text-right px-5 py-3 font-medium">Stock</th>
              <th className="text-right px-5 py-3 font-medium">Price</th>
              <th className="text-right px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-zinc-100 hover:bg-zinc-50" data-testid={`admin-product-row-${p.id}`}>
                <td className="px-5 py-3 flex items-center gap-3">
                  <div className="w-10 h-10 bg-zinc-100 rounded-md overflow-hidden flex-shrink-0">
                    {p.images?.[0] && <img src={p.images[0]} className="w-full h-full object-cover" alt="" />}
                  </div>
                  <div>
                    <div className="font-semibold">{p.name}</div>
                    {p.featured && <div className="text-[10px] overline text-[#002FA7]">Featured</div>}
                  </div>
                </td>
                <td className="px-5 py-3 text-zinc-600">{p.category}</td>
                <td className="px-5 py-3 text-right font-mono-tab">{p.stock}</td>
                <td className="px-5 py-3 text-right font-mono-tab">{money(p.price)}</td>
                <td className="px-5 py-3 text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startEdit(p)} data-testid={`edit-${p.id}`}><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => del(p)} data-testid={`del-${p.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
