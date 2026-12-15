
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { Product } from "../data/products";
import { useAuth } from "./AuthContext";

export type CartItem = {
  product: Product;
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  cartItems: CartItem[];
  cart: CartItem[];
  cartCount: number;
  totalItems: number;
  cartTotal: number;
  totalPrice: number;
  subtotal: number;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

const GUEST_STORAGE_KEY = "oneforall-cart-guest";

function getStorageKey(userId: string | null): string {
  return userId
    ? `oneforall-cart-${userId}`
    : GUEST_STORAGE_KEY;
}

function loadCart(storageKey: string): CartItem[] {
  try {
    const saved = localStorage.getItem(storageKey);

    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);

    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item): CartItem | null => {
        if (!item || typeof item !== "object") return null;

        const product = "product" in item ? item.product : item;
        const quantity = item.quantity;

        if (
          !product ||
          typeof product.id !== "string" ||
          typeof product.name !== "string" ||
          typeof product.price !== "number" ||
          typeof quantity !== "number" ||
          !Number.isInteger(quantity) ||
          quantity < 1
        ) {
          return null;
        }

        return {
          product: product as Product,
          quantity,
        };
      })
      .filter((item): item is CartItem => item !== null);
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();

  const storageKey = getStorageKey(user?.id ?? null);

  const [items, setItems] = useState<CartItem[]>([]);
  const [readyKey, setReadyKey] = useState<string | null>(null);

  // Load the correct cart whenever the authenticated account changes.
  useEffect(() => {
    if (authLoading) return;

    setReadyKey(null);
    setItems(loadCart(storageKey));
    setReadyKey(storageKey);
  }, [authLoading, storageKey]);

  // Never save until the correct account's cart has loaded.
  useEffect(() => {
    if (authLoading || readyKey !== storageKey) return;

    localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items, storageKey, readyKey, authLoading]);

  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      const amount = Math.max(1, Math.floor(quantity));

      setItems((current) => {
        const existing = current.find(
          (item) => item.product.id === product.id
        );

        if (existing) {
          return current.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + amount }
              : item
          );
        }

        return [...current, { product, quantity: amount }];
      });
    },
    []
  );

  const removeFromCart = useCallback((id: string) => {
    setItems((current) =>
      current.filter((item) => item.product.id !== id)
    );
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    const amount = Math.floor(quantity);

    if (amount <= 0) {
      setItems((current) =>
        current.filter((item) => item.product.id !== id)
      );
      return;
    }

    setItems((current) =>
      current.map((item) =>
        item.product.id === id
          ? { ...item, quantity: amount }
          : item
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const cartCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const cartTotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const value = useMemo(
    () => ({
      items,
      cartItems: items,
      cart: items,
      cartCount,
      totalItems: cartCount,
      cartTotal,
      totalPrice: cartTotal,
      subtotal: cartTotal,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    }),
    [
      items,
      cartCount,
      cartTotal,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider.");
  }

  return context;
}
