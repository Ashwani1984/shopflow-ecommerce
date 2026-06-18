import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, loading } = useAuth();
  const [cart, setCart] = useState({ items: [], subtotal: 0, tax: 0, shipping: 0, total: 0 });
  const [wishlist, setWishlist] = useState({ items: [] });

  const refreshCart = useCallback(async () => {
    if (!user) { setCart({ items: [], subtotal: 0, tax: 0, shipping: 0, total: 0 }); return; }
    try {
      const { data } = await api.get("/cart");
      setCart(data);
    } catch {}
  }, [user]);

  const refreshWishlist = useCallback(async () => {
    if (!user) { setWishlist({ items: [] }); return; }
    try {
      const { data } = await api.get("/wishlist");
      setWishlist(data);
    } catch {}
  }, [user]);

  useEffect(() => {
    if (loading) return;
    refreshCart();
    refreshWishlist();
  }, [loading, refreshCart, refreshWishlist]);

  const addToCart = async (product_id, quantity = 1) => {
    const { data } = await api.post("/cart/items", { product_id, quantity });
    setCart(data);
    return data;
  };
  const updateCart = async (product_id, quantity) => {
    const { data } = await api.put(`/cart/items/${product_id}`, { product_id, quantity });
    setCart(data);
    return data;
  };
  const removeFromCart = async (product_id) => {
    const { data } = await api.delete(`/cart/items/${product_id}`);
    setCart(data);
    return data;
  };
  const addToWishlist = async (product_id) => {
    const { data } = await api.post("/wishlist", { product_id });
    setWishlist(data);
  };
  const removeFromWishlist = async (product_id) => {
    const { data } = await api.delete(`/wishlist/${product_id}`);
    setWishlist(data);
  };

  const count = cart.items.reduce((a, b) => a + (b.quantity || 0), 0);
  const wlCount = wishlist.items.length;

  return (
    <CartContext.Provider value={{
      cart, wishlist, count, wlCount,
      refreshCart, refreshWishlist,
      addToCart, updateCart, removeFromCart,
      addToWishlist, removeFromWishlist,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
