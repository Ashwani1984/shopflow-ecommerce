import { useRef, useState } from "react";
import axios from "axios";
import { Upload, Loader2, X } from "lucide-react";
import { API_BASE } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/**
 * Multi-image uploader for product images.
 * - Accepts a list of URLs and an onChange callback.
 * - Uploads via POST /api/uploads/image (admin only).
 * - Supports adding by direct URL too.
 */
export function ImageUploader({ value = [], onChange, max = 6 }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [urlField, setUrlField] = useState("");

  const handleFile = async (file) => {
    if (!file) return;
    if (value.length >= max) { toast.error(`Max ${max} images`); return; }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = await axios.post(`${API_BASE}/uploads/image`, form, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });
      const fullUrl = data.url.startsWith("http") ? data.url : `${process.env.REACT_APP_BACKEND_URL}${data.url}`;
      onChange([...value, fullUrl]);
      toast.success("Image uploaded");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const addUrl = () => {
    if (!urlField.trim()) return;
    onChange([...value, urlField.trim()]);
    setUrlField("");
  };

  const remove = (idx) => onChange(value.filter((_, i) => i !== idx));

  return (
    <div data-testid="image-uploader">
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {value.map((url, idx) => (
          <div key={idx} className="relative aspect-square bg-zinc-100 rounded-md overflow-hidden group">
            <img src={url} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => remove(idx)}
              className="absolute top-1 right-1 h-6 w-6 grid place-items-center bg-white border border-zinc-200 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
              data-testid={`remove-image-${idx}`}
            >
              <X className="w-3 h-3" />
            </button>
            {idx === 0 && (
              <span className="absolute bottom-1 left-1 bg-zinc-900 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-sm">PRIMARY</span>
            )}
          </div>
        ))}
        {value.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="aspect-square border border-dashed border-zinc-300 rounded-md grid place-items-center hover:bg-zinc-50 transition-colors text-zinc-500"
            data-testid="upload-image-btn"
          >
            {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="mt-3 flex items-center gap-2">
        <input
          value={urlField}
          onChange={(e) => setUrlField(e.target.value)}
          placeholder="Or paste an image URL"
          className="flex-1 h-9 px-3 border border-zinc-200 rounded-md text-sm"
          data-testid="image-url-input"
        />
        <Button type="button" size="sm" variant="outline" onClick={addUrl} className="h-9 rounded-md" data-testid="add-url-btn">Add</Button>
      </div>
    </div>
  );
}
