import { useState } from "react";

/**
 * Image gallery with primary preview + thumbnail strip.
 */
export function ProductGallery({ images = [], alt = "" }) {
  const [active, setActive] = useState(0);
  if (!images.length) {
    return (
      <div className="aspect-[4/5] bg-zinc-100 rounded-md grid place-items-center text-xs text-zinc-400">No image</div>
    );
  }
  return (
    <div className="flex flex-col gap-4" data-testid="product-gallery">
      <div className="aspect-[4/5] bg-zinc-100 rounded-md overflow-hidden grain relative">
        <img src={images[active]} alt={alt} className="w-full h-full object-cover" />
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {images.map((src, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`aspect-square bg-zinc-100 rounded-md overflow-hidden border-2 transition-all ${i === active ? "border-zinc-900" : "border-transparent hover:border-zinc-300"}`}
              data-testid={`thumb-${i}`}
            >
              <img src={src} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
