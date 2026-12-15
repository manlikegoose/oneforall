
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Lock, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../data/products";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;

type ApiResponse = {
  message?: string;
  order?: { id?: string };
  id?: string;
  customerMessage?: string;
  orderId?: string;
  orderNumber?: string;
  orderStatus?: string;
  paymentStatus?: string;
  amount?: string;
};

async function readResponse(response: Response): Promise<ApiResponse> {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status}).`);
  }

  return data;
}

export default function Checkout() {
  const { cart, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [paymentAttempted, setPaymentAttempted] = useState(false);

  useEffect(() => {
    if (!orderId || !paymentAttempted) return;

    let active = true;
    let checking = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const checkStatus = async () => {
      if (!active || checking) return;

      checking = true;

      try {
        const response = await fetch(
          `${API}/payment-status/${encodeURIComponent(orderId)}`,
          { credentials: "include" },
        );

        const data = await readResponse(response);

        if (!active) return;

        const currentPaymentStatus = data.paymentStatus || "PENDING";

        setPaymentStatus(currentPaymentStatus);
        setOrderStatus(data.orderStatus || "PENDING");
        setOrderNumber(data.orderNumber || "");

        if (currentPaymentStatus === "SUCCESSFUL") {
          setMessage("Payment confirmed. Your order is being prepared.");
          clearCart();

          navigate(
            `/order-confirmation/${encodeURIComponent(orderId)}`,
            { replace: true },
          );

          return;
        }

        if (currentPaymentStatus === "FAILED") {
          setMessage(
            "The payment was not completed. Please contact the studio for assistance.",
          );
          return;
        }
      } catch (err) {
        if (active) {
          console.error("Payment status check failed:", err);
        }
      } finally {
        checking = false;
      }

      if (active) {
        timer = setTimeout(checkStatus, 4000);
      }
    };

    checkStatus();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [orderId, paymentAttempted, clearCart, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading || paymentAttempted || cart.length === 0) return;

    setLoading(true);
    setError("");
    setMessage("");

    let createdOrderId = "";

    try {
      const orderResponse = await fetch(`${API}/checkout`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });

      const orderData = await readResponse(orderResponse);
      createdOrderId = orderData.order?.id || orderData.id || "";

      if (!createdOrderId) {
        throw new Error("The server did not return an order ID.");
      }

      setOrderId(createdOrderId);
      setPaymentAttempted(true);
      setPaymentStatus("PENDING");
      setMessage("Requesting your M-Pesa payment prompt...");

      const paymentResponse = await fetch(`${API}/payments/stk-push`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: createdOrderId,
          phone,
        }),
      });

      const paymentData = await readResponse(paymentResponse);

      setMessage(
        paymentData.customerMessage ||
          paymentData.message ||
          "Payment prompt requested. Check your phone.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Checkout could not be completed.",
      );

      // Preserve the created order and prevent accidental duplicate orders.
      if (createdOrderId) {
        setOrderId(createdOrderId);
        setPaymentAttempted(true);
        setPaymentStatus("PENDING");
        setMessage(
          "Your order was created, but the payment request could not be confirmed. Check the payment status before taking any further action.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  if (cart.length === 0 && !orderId) {
    return (
      <main className="checkout-empty">
        <ShoppingBag size={35} />
        <h1>Your bag is empty.</h1>
        <p>Explore the collection and find something considered.</p>
        <Link to="/shop" className="primary-button">
          Explore collection
        </Link>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="checkout-heading">
        <span className="eyebrow">ONEFORALL · YOUR ORDER</span>
        <h1>{orderId ? "Your payment." : "Complete your order."}</h1>
        <p>A considered selection, prepared for your space.</p>
      </div>

      <div className="checkout-layout">
        <section className="checkout-form-section">
          {!orderId ? (
            <form onSubmit={handleSubmit}>
              <div className="checkout-section-heading">
                <span>01</span>
                <h2>M-Pesa information</h2>
              </div>

              <div className="checkout-fields">
                <label>
                  M-Pesa phone number
                  <input
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="07XX XXX XXX"
                    required
                    disabled={loading}
                  />
                </label>
              </div>

              <div className="checkout-section-heading">
                <span>02</span>
                <h2>Payment method</h2>
              </div>

              <div className="payment-option">
                <div className="payment-option-icon">M</div>
                <div>
                  <strong>M-Pesa</strong>
                  <p>Mobile money payment</p>
                </div>
                <span className="payment-selected">Selected</span>
              </div>

              <p className="checkout-payment-note">
                An M-Pesa payment prompt will be sent to your phone. Follow the
                instructions on your device.
              </p>

              <button
                type="submit"
                className="checkout-submit"
                disabled={loading || paymentAttempted}
              >
                {loading ? "Processing..." : "Place order & pay"}
              </button>
            </form>
          ) : (
            <div className="checkout-message" role="status">
              <h2>Payment status</h2>
              <p>
                <strong>{paymentStatus || "PENDING"}</strong>
              </p>
              <p>{message}</p>

              {orderNumber && <p>Order: {orderNumber}</p>}

              {paymentStatus === "PENDING" && (
                <p>Waiting for payment confirmation. Keep this page open.</p>
              )}

              {paymentStatus === "SUCCESSFUL" && (
                <p>Your payment has been confirmed by ONEFORALL.</p>
              )}

              {paymentStatus === "FAILED" && (
                <p>Your order needs attention. Please contact the studio.</p>
              )}

              {orderStatus && <p>Order status: {orderStatus}</p>}

              <Link to="/account" className="checkout-back">
                View your account
              </Link>
            </div>
          )}

          {error && (
            <p className="checkout-message" role="alert">
              {error}
            </p>
          )}

          <p className="checkout-security">
            <Lock size={14} />
            Payment status is retrieved securely from the backend.
          </p>
        </section>

        <aside className="checkout-summary">
          <span className="eyebrow">YOUR SELECTION</span>
          <h2>Order summary</h2>

          <div className="checkout-items">
            {cart.map((item) => (
              <div className="checkout-item" key={item.product.id}>
                <img src={item.product.image} alt={item.product.name} />
                <div className="checkout-item-info">
                  <strong>{item.product.name}</strong>
                  <span>Quantity: {item.quantity}</span>
                  <span>
                    {formatPrice(item.product.price * item.quantity)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="checkout-total-row">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          <div className="checkout-grand-total">
            <span>Estimated subtotal</span>
            <strong>{formatPrice(subtotal)}</strong>
          </div>

          <p className="checkout-summary-note">
            Final prices and stock are verified by the server.
          </p>

          <Link to="/cart" className="checkout-back">
            <ArrowLeft size={15} /> Return to bag
          </Link>
        </aside>
      </div>
    </main>
  );
}
