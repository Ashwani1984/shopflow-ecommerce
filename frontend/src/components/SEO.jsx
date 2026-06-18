import { useEffect } from "react";

/**
 * Lightweight SEO helper — sets document.title and a few meta tags.
 * Avoids adding react-helmet as a dependency.
 */
export function SEO({ title, description, image }) {
  useEffect(() => {
    if (title) document.title = `${title} · Shopflow`;
    const setMeta = (name, content, attr = "name") => {
      if (!content) return;
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };
    setMeta("description", description);
    setMeta("og:title", title ? `${title} · Shopflow` : "Shopflow", "property");
    setMeta("og:description", description, "property");
    if (image) setMeta("og:image", image, "property");
    setMeta("twitter:card", "summary_large_image");
  }, [title, description, image]);

  return null;
}
