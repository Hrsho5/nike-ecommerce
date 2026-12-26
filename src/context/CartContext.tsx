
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

const GUEST_CART_KEY = "nike-cart-guest";
const CART_EVENT = "nike-cart-updated";
const SESSION_EVENT = "nike-session-updated";
const SESSION_BROADCAST_KEY = "nike-session-broadcast";

let currentUserId: string | null = null;
let accountSaveQueue: Promise<void> = Promise.resolve();
let sessionChannel: BroadcastChannel | null = null;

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

/**
 * Notify this tab and other tabs that the browser session changed.
 * The cookie itself remains inaccessible to JavaScript.
 */
export function notifySessionChange() {
  if (typeof window === "undefined") return;

  window.dispatchEvent(new Event(SESSION_EVENT));

  try {
    if ("BroadcastChannel" in window) {
      if (!sessionChannel) {
        sessionChannel = new BroadcastChannel(SESSION_EVENT);
      }

      sessionChannel.postMessage({ type: "session-changed" });
    }
  } catch {
    // The storage event below remains as a fallback.
  }

  try {
    localStorage.setItem(
      SESSION_BROADCAST_KEY,
      String(Date.now())
    );
  } catch {
    // Cross-tab notification may be unavailable in restricted storage.
  }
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

// Save a registered user's cart to MongoDB.
// The API verifies expectedUserId against the cookie session.
function saveAccountCart(
  items: CartItem[],
  userId: string
) {
  accountSaveQueue = accountSaveQueue
    .then(async () => {
      // Skip queued saves after this tab changes account.
      if (currentUserId !== userId) return;

      const response = await fetch("/api/cart", {
        method: "PUT",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items,
          expectedUserId: userId,
        }),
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
  expectedUserId: string
): Promise<CartItem[]> {
  const response = await fetch("/api/cart", {
    credentials: "same-origin",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to fetch account cart.");
  }

  const data = await response.json();

  if (
    !data.success ||
    String(data.userId) !== expectedUserId ||
    !Array.isArray(data.items)
  ) {
    throw new Error("Account changed or invalid cart response.");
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

  // Verify the cookie session and load the corresponding account cart.
  const checkCurrentUser = useCallback(async () => {
    const requestId = ++requestVersion.current;

    const isCurrentRequest = () =>
      requestVersion.current === requestId;

    try {
      const authResponse = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });

      if (!isCurrentRequest()) return;

      // If authentication cannot be verified, do not keep showing
      // the previously active account's cart.
      if (!authResponse.ok) {
        setCurrentUserId(null);
        return;
      }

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

      // Remember the previous identity before switching.
      // This determines whether guest-cart merging is allowed.
      const previousUserId = currentUserId;

      // Switch identity immediately after confirming the account.
      // The cart now reads only this account's cache (or an empty cart).
      // Account A's cart cannot remain visible while Account B loads.
      setCurrentUserId(nextUserId);

      // Fetch the newly active account's cart from MongoDB.
      const accountItems = await fetchAccountCart(nextUserId);

      if (!isCurrentRequest()) return;

      let finalItems = accountItems;

      const guestItems = parseCart(
        sessionStorage.getItem(GUEST_CART_KEY) || "[]"
      );

      // Merge guest items only when moving from guest to an account.
      // Switching directly from Account A to Account B never merges A's cart.
      if (!previousUserId && guestItems.length > 0) {
        finalItems = mergeCarts(accountItems, guestItems);

        const saveResponse = await fetch("/api/cart", {
          method: "PUT",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            items: finalItems,
            expectedUserId: nextUserId,
          }),
        });

        if (!saveResponse.ok) {
          throw new Error("Unable to merge guest cart.");
        }

        if (!isCurrentRequest()) return;

        sessionStorage.removeItem(GUEST_CART_KEY);
      }

      if (!isCurrentRequest()) return;

      // Store only the confirmed account's cart in its own cache.
      sessionStorage.setItem(
        getCartKey(nextUserId),
        JSON.stringify(finalItems)
      );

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

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === SESSION_BROADCAST_KEY) {
        void checkCurrentUser();
      }
    };

    let channel: BroadcastChannel | null = null;

    if ("BroadcastChannel" in window) {
      try {
        channel = new BroadcastChannel(SESSION_EVENT);
        channel.addEventListener(
          "message",
          handleSessionChange
        );
      } catch {
        channel = null;
      }
    }

    window.addEventListener(
      SESSION_EVENT,
      handleSessionChange
    );
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", handleSessionChange);

    return () => {
      requestVersion.current += 1;

      window.removeEventListener(
        SESSION_EVENT,
        handleSessionChange
      );
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", handleSessionChange);

      channel?.removeEventListener(
        "message",
        handleSessionChange
      );
      channel?.close();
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
        saveAccountCart(items, userId);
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
