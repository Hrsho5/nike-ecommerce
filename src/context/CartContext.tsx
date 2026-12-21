
"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  ReactNode,
  useEffect,
  useCallback,
  useRef,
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

const SESSION_KEY = "nike-tab-session";
const GUEST_CART_KEY = "nike-cart-guest";
const CART_EVENT = "nike-cart-updated";
const SESSION_EVENT = "nike-session-updated";

let currentUserId: string | null = null;
let accountSaveQueue: Promise<void> = Promise.resolve();

const userListeners = new Set<() => void>();

function getUserSnapshot() {
  return currentUserId;
}

function getServerUserSnapshot() {
  return null;
}

function subscribeToUser(callback: () => void) {
  userListeners.add(callback);

  return () => {
    userListeners.delete(callback);
  };
}

function getCartKey(userId: string | null) {
  return userId ? `nike-cart-${userId}` : GUEST_CART_KEY;
}

function getServerCartSnapshot() {
  return "[]";
}

function parseCart(snapshot: string): CartItem[] {
  try {
    const parsed = JSON.parse(snapshot);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is CartItem =>
        item !== null &&
        typeof item === "object" &&
        Number.isSafeInteger(item.id) &&
        item.id > 0 &&
        typeof item.name === "string" &&
        typeof item.price === "string" &&
        typeof item.image === "string" &&
        typeof item.size === "string" &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

function notifyCartChange() {
  window.dispatchEvent(new Event(CART_EVENT));
}

function setCurrentUserId(userId: string | null) {
  if (currentUserId === userId) return;

  currentUserId = userId;

  userListeners.forEach((listener) => listener());

  notifyCartChange();
}

function subscribeToCart(callback: () => void) {
  window.addEventListener(CART_EVENT, callback);

  return () => {
    window.removeEventListener(CART_EVENT, callback);
  };
}

// Merge guest products with the existing MongoDB cart.
function mergeCarts(
  accountItems: CartItem[],
  guestItems: CartItem[]
): CartItem[] {
  const mergedItems = [...accountItems];

  guestItems.forEach((guestItem) => {
    const existingIndex = mergedItems.findIndex(
      (item) =>
        item.id === guestItem.id &&
        item.size === guestItem.size
    );

    if (existingIndex !== -1) {
      mergedItems[existingIndex] = {
        ...mergedItems[existingIndex],
        quantity:
          mergedItems[existingIndex].quantity +
          guestItem.quantity,
      };
    } else {
      mergedItems.push(guestItem);
    }
  });

  return mergedItems;
}

// Save the registered user's cart to MongoDB.
function saveAccountCart(
  items: CartItem[],
  token: string
) {
  // Keep saves in order so rapid cart changes do not overwrite
  // one another within the same browser tab.
  accountSaveQueue = accountSaveQueue
    .then(async () => {
      // Do not send an old account's queued save after logout
      // or after this tab has switched to another session.
      if (sessionStorage.getItem(SESSION_KEY) !== token) {
        return;
      }

      const response = await fetch("/api/cart", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items }),
      });

      if (!response.ok) {
        throw new Error("Unable to save cart to MongoDB.");
      }
    })
    .catch((error) => {
      console.error("MongoDB cart save failed:", error);
    });
}

// Fetch the registered user's cart from MongoDB.
async function fetchAccountCart(
  token: string
): Promise<CartItem[]> {
  const response = await fetch("/api/cart", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to fetch account cart.");
  }

  const data = await response.json();

  if (!data.success || !Array.isArray(data.items)) {
    throw new Error("Invalid cart response.");
  }

  return parseCart(JSON.stringify(data.items));
}

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const userId = useSyncExternalStore(
    subscribeToUser,
    getUserSnapshot,
    getServerUserSnapshot
  );

  // Identifies the newest authentication/cart loading request.
  const requestVersion = useRef(0);

  // Verify this tab's session and load its account cart.
  const checkCurrentUser = useCallback(async () => {
    const requestId = ++requestVersion.current;
    const token = sessionStorage.getItem(SESSION_KEY);

    const isCurrentRequest = () =>
      requestVersion.current === requestId &&
      sessionStorage.getItem(SESSION_KEY) === token;

    if (!token) {
      setCurrentUserId(null);
      return;
    }

    try {
      const authResponse = await fetch("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      // Ignore responses belonging to an older session/request.
      if (!isCurrentRequest()) return;

      if (authResponse.status === 401) {
        sessionStorage.removeItem(SESSION_KEY);
        setCurrentUserId(null);
        return;
      }

      if (!authResponse.ok) return;

      const authData = await authResponse.json();

      if (!isCurrentRequest()) return;

      const nextUserId =
        authData.success && authData.user?.id
          ? String(authData.user.id)
          : null;

      if (!nextUserId) {
        setCurrentUserId(null);
        return;
      }

      const accountItems = await fetchAccountCart(token);

      // The account may have changed while the cart was loading.
      if (!isCurrentRequest()) return;

      let finalItems = accountItems;

      const guestItems = parseCart(
        sessionStorage.getItem(GUEST_CART_KEY) || "[]"
      );

      // Merge guest items only when moving from a guest session
      // to a registered account.
      if (!currentUserId && guestItems.length > 0) {
        finalItems = mergeCarts(accountItems, guestItems);

        const saveResponse = await fetch("/api/cart", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ items: finalItems }),
        });

        if (!saveResponse.ok) {
          throw new Error("Unable to merge guest cart.");
        }

        // Do not remove guest items if the session changed
        // while the merge request was running.
        if (!isCurrentRequest()) return;

        sessionStorage.removeItem(GUEST_CART_KEY);
      }

      if (!isCurrentRequest()) return;

      sessionStorage.setItem(
        getCartKey(nextUserId),
        JSON.stringify(finalItems)
      );

      setCurrentUserId(nextUserId);

      // Refresh the displayed cart even if the user ID did not change.
      notifyCartChange();
    } catch (error) {
      if (isCurrentRequest()) {
        console.error(
          "Cart authentication/load failed:",
          error
        );
      }
    }
  }, []);

  useEffect(() => {
    void checkCurrentUser();

    const handleSessionChange = () => {
      void checkCurrentUser();
    };

    window.addEventListener(
      SESSION_EVENT,
      handleSessionChange
    );

    window.addEventListener("focus", handleSessionChange);

    return () => {
      // Invalidate any requests still running when the provider
      // is unmounted.
      requestVersion.current += 1;

      window.removeEventListener(
        SESSION_EVENT,
        handleSessionChange
      );

      window.removeEventListener(
        "focus",
        handleSessionChange
      );
    };
  }, [checkCurrentUser]);

  // Read the guest or account cart from this tab's local cache.
  const getCartSnapshot = useCallback(() => {
    return (
      sessionStorage.getItem(getCartKey(userId)) || "[]"
    );
  }, [userId]);

  const cartSnapshot = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot
  );

  const cartItems = parseCart(cartSnapshot);

  // Update local cache and persist registered-user carts in MongoDB.
  const saveCart = useCallback(
    (items: CartItem[]) => {
      sessionStorage.setItem(
        getCartKey(userId),
        JSON.stringify(items)
      );

      notifyCartChange();

      if (userId) {
        const token = sessionStorage.getItem(SESSION_KEY);

        if (token) {
          saveAccountCart(items, token);
        }
      }
    },
    [userId]
  );

  const addToCart = (
    product: Omit<CartItem, "quantity">
  ) => {
    const previousItems = parseCart(getCartSnapshot());

    const existingItem = previousItems.find(
      (item) =>
        item.id === product.id &&
        item.size === product.size
    );

    let updatedItems: CartItem[];

    if (existingItem) {
      updatedItems = previousItems.map((item) =>
        item.id === product.id &&
        item.size === product.size
          ? {
              ...item,
              quantity: item.quantity + 1,
            }
          : item
      );
    } else {
      updatedItems = [
        ...previousItems,
        {
          ...product,
          quantity: 1,
        },
      ];
    }

    saveCart(updatedItems);
  };

  const updateQuantity = (
    id: number,
    size: string,
    quantity: number
  ) => {
    if (quantity <= 0) {
      removeFromCart(id, size);
      return;
    }

    const previousItems = parseCart(getCartSnapshot());

    const updatedItems = previousItems.map((item) =>
      item.id === id && item.size === size
        ? { ...item, quantity }
        : item
    );

    saveCart(updatedItems);
  };

  const removeFromCart = (
    id: number,
    size: string
  ) => {
    const previousItems = parseCart(getCartSnapshot());

    const updatedItems = previousItems.filter(
      (item) =>
        !(item.id === id && item.size === size)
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
    throw new Error(
      "useCart must be used inside CartProvider"
    );
  }

  return context;
}
