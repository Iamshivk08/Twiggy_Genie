import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
  RefreshCw,
} from "lucide-react";

import {
  getCart,
  updateCart,
  removeFromCart,
  clearCart,
} from "../services/cartService";

import {
  placeOrder,
  createPayment,
  verifyPayment,
} from "../services/paymentService";

import "./CartDrawer.css";

const CART_IMAGES = [
  "https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=500&q=80",
  "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=500&q=80",
  "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=500&q=80",
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&q=80",
];

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(true), {
        once: true,
      });

      existingScript.addEventListener("error", () => resolve(false), {
        once: true,
      });

      return;
    }

    const script = document.createElement("script");

    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;

    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
};

function CartDrawer({ onClose, onContinue, onCartChange }) {
  const [cart, setCart] = useState({
    items: [],
    total_items: 0,
    total_price: 0,
    subtotal: 0,
  });

  const [loading, setLoading] = useState(true);
  const [busyDish, setBusyDish] = useState(null);
  const [clearing, setClearing] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const onCartChangeRef = useRef(onCartChange);

  useEffect(() => {
    onCartChangeRef.current = onCartChange;
  }, [onCartChange]);

  const loadCart = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getCart();

      setCart(result);

      onCartChangeRef.current?.(
        Number(result.total_items || result.total_quantity || 0),
      );
    } catch (err) {
      console.error("Cart loading error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to load your cart. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const handleQuantityChange = async (item, nextQuantity) => {
    if (nextQuantity < 1 || busyDish !== null || clearing || checkingOut) {
      return;
    }

    setBusyDish(item.dish_id);
    setError("");
    setSuccess("");

    try {
      await updateCart(item.dish_id, nextQuantity);
      await loadCart();
    } catch (err) {
      console.error("Cart update error:", err);

      setError(
        err.response?.data?.detail ||
          "Could not update the quantity. Please try again.",
      );
    } finally {
      setBusyDish(null);
    }
  };

  const handleRemove = async (dishId) => {
    if (busyDish !== null || clearing || checkingOut) return;

    setBusyDish(dishId);
    setError("");
    setSuccess("");

    try {
      await removeFromCart(dishId);
      await loadCart();
    } catch (err) {
      console.error("Cart removal error:", err);

      setError(
        err.response?.data?.detail ||
          "Could not remove this item. Please try again.",
      );
    } finally {
      setBusyDish(null);
    }
  };

  const handleClearCart = async () => {
    if (!cart.items?.length || clearing || busyDish !== null || checkingOut) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to remove all items from your cart?",
    );

    if (!confirmed) return;

    setClearing(true);
    setError("");
    setSuccess("");

    try {
      await clearCart();
      await loadCart();
    } catch (err) {
      console.error("Clear cart error:", err);

      setError(
        err.response?.data?.detail ||
          "Could not clear your cart. Please try again.",
      );
    } finally {
      setClearing(false);
    }
  };

  const items = cart.items || [];

  const subtotal = Number(cart.subtotal ?? cart.total_price ?? 0);

  // CHECKOUT AND RAZORPAY PAYMENT
  const handleCheckout = async () => {
    if (
      checkingOut ||
      loading ||
      clearing ||
      busyDish !== null ||
      items.length === 0
    ) {
      return;
    }

    setCheckingOut(true);
    setError("");
    setSuccess("");

    try {
      // Step 1: Load Razorpay Checkout script
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        throw new Error(
          "Unable to load Razorpay. Please check your internet connection.",
        );
      }

      // Step 2: Create order in backend
      const order = await placeOrder();

      if (!order?.order_id) {
        throw new Error("Order creation failed. Please try again.");
      }

      // Step 3: Create Razorpay order in backend
      const payment = await createPayment(order.order_id);

      // The API historically returned razorpay_key_id; accept both names.
      const razorpayKeyId = payment?.key_id || payment?.razorpay_key_id;

      if (!razorpayKeyId || !payment?.razorpay_order_id || !payment?.amount) {
        console.error("Invalid payment initialization response:", payment);
        throw new Error(
          "Payment initialization failed. The backend did not return a Razorpay key, order ID, and amount.",
        );
      }

      // Step 4: Configure Razorpay Checkout
      const options = {
        key: razorpayKeyId,
        amount: payment.amount,
        currency: payment.currency || "INR",
        name: "Twiggy Genie",
        description: `Payment for order #${order.order_id}`,
        order_id: payment.razorpay_order_id,

        handler: async (response) => {
          try {
            // Step 5: Verify payment on backend
            const verification = await verifyPayment(response);

            const verifiedStatus =
              verification?.payment_status || verification?.status;

            if (
              verifiedStatus !== "paid" &&
              verification?.message !== "Payment already verified"
            ) {
              throw new Error(
                verification?.message || "Payment could not be confirmed.",
              );
            }

            setSuccess(
              `Payment successful! Your order #${order.order_id} is confirmed.`,
            );

            await loadCart();

            window.alert(
              `Payment successful!\nYour order #${order.order_id} has been confirmed.`,
            );

            onClose?.();
          } catch (verificationError) {
            console.error("Payment verification error:", verificationError);

            setError(
              verificationError.response?.data?.detail ||
                verificationError.message ||
                "Payment verification failed. Please contact support before retrying.",
            );
          } finally {
            setCheckingOut(false);
          }
        },

        modal: {
          ondismiss: () => {
            setCheckingOut(false);
          },
        },

        theme: {
          color: "#68734c",
        },
      };

      // Step 6: Open Razorpay payment window
      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", (response) => {
        console.error("Razorpay payment failed:", response.error);

        setError(
          response.error?.description || "Payment failed. Please try again.",
        );

        setCheckingOut(false);
      });

      razorpay.open();
    } catch (err) {
      console.error("Checkout error:", err);

      setError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to start checkout. Please try again.",
      );

      setCheckingOut(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="tg-cart-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={checkingOut ? undefined : onClose}
      >
        <motion.aside
          className="tg-cart-drawer"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "tween", duration: 0.28 }}
          onClick={(event) => event.stopPropagation()}
        >
          {/* HEADER */}
          <div className="tg-cart-header">
            <div>
              <span className="tg-cart-eyebrow">YOUR GOOD STUFF</span>

              <h2>Your cart</h2>

              <p>
                {cart.total_items || 0} item
                {Number(cart.total_items || 0) === 1 ? "" : "s"} in your bag
              </p>
            </div>

            <button
              className="tg-cart-close"
              onClick={onClose}
              aria-label="Close cart"
              disabled={checkingOut}
            >
              <X size={21} />
            </button>
          </div>

          {/* ERROR */}
          {error && (
            <div className="tg-cart-error">
              <span>{error}</span>

              <button onClick={loadCart} disabled={checkingOut}>
                Retry
              </button>
            </div>
          )}

          {/* SUCCESS */}
          {success && <div className="tg-cart-success">{success}</div>}

          {/* CART CONTENT */}
          <div className="tg-cart-body">
            {loading ? (
              <div className="tg-cart-loading">
                <RefreshCw className="tg-spin" size={25} />

                <p>Loading your delicious picks...</p>
              </div>
            ) : items.length === 0 ? (
              <div className="tg-cart-empty">
                <div className="tg-cart-empty-icon">
                  <ShoppingBag size={34} />
                </div>

                <h3>Your cart is taking a little break.</h3>

                <p>
                  Looks like you haven't added anything yet. Explore the menu
                  and find something delicious.
                </p>

                <button className="tg-cart-explore" onClick={onContinue}>
                  Explore the menu
                  <ArrowRight size={17} />
                </button>
              </div>
            ) : (
              <>
                {/* CART ACTIONS */}
                <div className="tg-cart-list-heading">
                  <span>YOUR SELECTION</span>

                  <button
                    onClick={handleClearCart}
                    disabled={clearing || busyDish !== null || checkingOut}
                  >
                    <Trash2 size={14} />

                    {clearing ? "Clearing..." : "Clear cart"}
                  </button>
                </div>

                {/* CART ITEMS */}
                <div className="tg-cart-items">
                  {items.map((item, index) => (
                    <motion.article
                      className="tg-cart-item"
                      key={item.dish_id}
                      layout
                    >
                      <img
                        className="tg-cart-item-image"
                        src={CART_IMAGES[index % CART_IMAGES.length]}
                        alt={item.dish_name}
                        loading="lazy"
                      />

                      <div className="tg-cart-item-details">
                        <div className="tg-cart-item-top">
                          <div>
                            <h3>{item.dish_name}</h3>

                            <span className="tg-cart-unit-price">
                              {money(item.price)} each
                            </span>
                          </div>

                          <button
                            className="tg-cart-remove"
                            onClick={() => handleRemove(item.dish_id)}
                            disabled={
                              busyDish !== null || clearing || checkingOut
                            }
                            aria-label={`Remove ${item.dish_name}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        <div className="tg-cart-item-bottom">
                          {/* QUANTITY */}
                          <div className="tg-quantity-control">
                            <button
                              onClick={() =>
                                handleQuantityChange(
                                  item,
                                  Number(item.quantity) - 1,
                                )
                              }
                              disabled={
                                Number(item.quantity) <= 1 ||
                                busyDish !== null ||
                                clearing ||
                                checkingOut
                              }
                              aria-label="Decrease quantity"
                            >
                              <Minus size={14} />
                            </button>

                            <span>
                              {busyDish === item.dish_id
                                ? "..."
                                : item.quantity}
                            </span>

                            <button
                              onClick={() =>
                                handleQuantityChange(
                                  item,
                                  Number(item.quantity) + 1,
                                )
                              }
                              disabled={
                                busyDish !== null || clearing || checkingOut
                              }
                              aria-label="Increase quantity"
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          {/* ITEM TOTAL */}
                          <strong className="tg-cart-line-total">
                            {money(item.item_total)}
                          </strong>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* ORDER SUMMARY */}
          {items.length > 0 && !loading && (
            <div className="tg-cart-summary">
              <div className="tg-cart-summary-row">
                <span>Subtotal</span>

                <strong>{money(subtotal)}</strong>
              </div>

              <p className="tg-cart-summary-note">
                Delivery charges and taxes, if applicable, are calculated during
                checkout.
              </p>

              <button
                className="tg-cart-checkout"
                onClick={handleCheckout}
                disabled={checkingOut || clearing || busyDish !== null}
              >
                {checkingOut ? (
                  <>
                    <RefreshCw className="tg-spin" size={17} />
                    Processing...
                  </>
                ) : (
                  <>
                    Proceed to Payment
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

              <div className="tg-cart-secure-note">
                <ShoppingBag size={14} />
                Secure checkout powered by Razorpay
              </div>
            </div>
          )}
        </motion.aside>
      </motion.div>
    </AnimatePresence>
  );
}

export default CartDrawer;
