
"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  ReactNode,
} from "react";

interface CartItem {
  id: number;
  name: string;
  price: string;
  image: string;
  size: string;
  quantity: number;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Omit<CartItem, "quantity">) => void;
  cartCount: number;
  updateQuantity: (id: number, size: string, quantity: number) => void;
  removeFromCart: (id: number, size: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = "nike-cart";
const CART_EVENT = "nike-cart-updated";

function getCartSnapshot() {
  if (typeof window === "undefined") return "[]";
  return localStorage.getItem(STORAGE_KEY) || "[]";
}

function getServerCartSnapshot() {
  return "[]";
}

function subscribeToCart(callback: () => void) {
  window.addEventListener(CART_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(CART_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function parseCart(snapshot: string): CartItem[] {
  try {
    const parsed = JSON.parse(snapshot);

    if (!Array.isArray(parsed)) return [];

    return parsed.map((item) => ({
      ...item,
      size: item.size || "Not selected",
    }));
  } catch {
    return [];
  }
}

function saveCart(items: CartItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CART_EVENT));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const cartSnapshot = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot
  );

  const cartItems = parseCart(cartSnapshot);

  const addToCart = (product: Omit<CartItem, "quantity">) => {
    const previousItems = parseCart(getCartSnapshot());

    const existingItem = previousItems.find(
      (item) => item.id === product.id && item.size === product.size
    );

    let updatedItems: CartItem[];

    if (existingItem) {
      updatedItems = previousItems.map((item) =>
        item.id === product.id && item.size === product.size
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    } else {
      updatedItems = [...previousItems, { ...product, quantity: 1 }];
    }

    saveCart(updatedItems);
  };

  const updateQuantity = (
    id: number,
    size: string,
    quantity: number
  ) => {
    const previousItems = parseCart(getCartSnapshot());

    if (quantity <= 0) {
      removeFromCart(id, size);
      return;
    }

    const updatedItems = previousItems.map((item) =>
      item.id === id && item.size === size
        ? { ...item, quantity }
        : item
    );

    saveCart(updatedItems);
  };

  const removeFromCart = (id: number, size: string) => {
    const previousItems = parseCart(getCartSnapshot());

    const updatedItems = previousItems.filter(
      (item) => !(item.id === id && item.size === size)
    );

    saveCart(updatedItems);
  };

  const clearCart = () => {
    saveCart([]);
  };

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        addToCart,
        cartCount,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
