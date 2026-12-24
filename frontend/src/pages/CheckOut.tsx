import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Lock, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../data/products";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;

const POCHI_PHONE = import.meta.env.VITE_POCHI_PHONE || "";

type ApiResponse = {
  message?: string;
  order?: {
    id?: string;
    orderNumber?: string;
    total?: string | number;
  };
  id?: string;
  orderNumber?: string;
  orderStatus?: string;
  paymentStatus?: string;
  amount?: string | number;
  submitted?: boolean;
};

type DeliveryDetails = {
  recipientName: string;
  recipientPhone: string;
  deliveryCounty: string;
  deliveryTown: string;
  deliveryArea: string;
  deliveryAddress: string;
  deliveryApartment: string;
  deliveryLandmark: string;
  deliveryInstructions: string;
};

const initialDelivery: DeliveryDetails = {
  recipientName: "",
  recipientPhone: "",
  deliveryCounty: "",
  deliveryTown: "",
  deliveryArea: "",
  deliveryAddress: "",
  deliveryApartment: "",
  deliveryLandmark: "",
  deliveryInstructions: "",
};

async function readResponse(response: Response): Promise<ApiResponse> {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed (${response.status}).`,
    );
  }

  return data;
}

export default function Checkout() {
  const { cart, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [delivery, setDelivery] =
    useState<DeliveryDetails>(initialDelivery);

  const [phone, setPhone] = useState("");
  const [transactionCode, setTransactionCode] = useState("");

  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [orderAmount, setOrderAmount] = useState<number | null>(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [paymentStatus, setPaymentStatus] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);

  function updateDelivery(
    field: keyof DeliveryDetails,
    value: string,
  ) {
    setDelivery((current) => ({
      ...current,
      [field]: value,
    }));
  }

  // Check payment status after the customer submits their Pochi details.
  useEffect(() => {
    if (!orderId || !paymentSubmitted) return;

    let active = true;
    let checking = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const checkStatus = async () => {
      if (!active || checking) return;

      checking = true;
      let continuePolling = true;

      try {
        const response = await fetch(
          `${API}/payment-status/${encodeURIComponent(orderId)}`,
          {
            credentials: "include",
          },
        );

        const data = await readResponse(response);

        if (!active) return;

        const currentPaymentStatus =
          data.paymentStatus || "PENDING";

        setPaymentStatus(currentPaymentStatus);
        setOrderStatus(data.orderStatus || "PENDING");
        setOrderNumber(data.orderNumber || "");

        if (data.amount !== undefined) {
          setOrderAmount(Number(data.amount));
        }

        if (currentPaymentStatus === "SUCCESSFUL") {
          continuePolling = false;

          setMessage(
            "Payment confirmed. Your order is being prepared.",
          );

          clearCart();

          navigate(
            `/order-confirmation/${encodeURIComponent(orderId)}`,
            { replace: true },
          );

          return;
        }

        if (currentPaymentStatus === "FAILED") {
          continuePolling = false;

          setMessage(
            "Your payment could not be verified. Please contact the studio.",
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

      if (active && continuePolling) {
        timer = setTimeout(checkStatus, 5000);
      }
    };

    checkStatus();

    return () => {
      active = false;

      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [orderId, paymentSubmitted, clearCart, navigate]);

  // Create the order.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading || orderId || cart.length === 0) return;

    if (!POCHI_PHONE) {
      setError(
        "Pochi payment number is not configured. Please contact the studio.",
      );
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const orderResponse = await fetch(`${API}/checkout`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
          delivery: {
            recipientName: delivery.recipientName.trim(),
            recipientPhone: delivery.recipientPhone.trim(),
            deliveryCounty: delivery.deliveryCounty.trim(),
            deliveryTown: delivery.deliveryTown.trim(),
            deliveryArea: delivery.deliveryArea.trim(),
            deliveryAddress: delivery.deliveryAddress.trim(),
            deliveryApartment: delivery.deliveryApartment.trim(),
            deliveryLandmark: delivery.deliveryLandmark.trim(),
            deliveryInstructions:
              delivery.deliveryInstructions.trim(),
          },
        }),
      });

      const orderData = await readResponse(orderResponse);

      const createdOrderId =
        orderData.order?.id || orderData.id || "";

      if (!createdOrderId) {
        throw new Error("The server did not return an order ID.");
      }

      setOrderId(createdOrderId);

      setOrderNumber(
        orderData.order?.orderNumber ||
          orderData.orderNumber ||
          "",
      );

      const total =
        orderData.order?.total ?? orderData.amount;

      if (total !== undefined) {
        setOrderAmount(Number(total));
      }

      setPaymentStatus("PENDING");

      setMessage(
        "Your order has been created. Complete your Pochi payment below.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Your order could not be created.",
      );
    } finally {
      setLoading(false);
    }
  }

  // Submit the customer's Pochi transaction details.
  async function handlePaymentSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (loading || !orderId || paymentSubmitted) return;

    const cleanedCode = transactionCode
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "");

    if (!/^[A-Z0-9]{8,12}$/.test(cleanedCode)) {
      setError(
        "Enter a valid M-PESA transaction code (8–12 letters or numbers).",
      );
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/payments/pochi/submit`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderId,
            phone: phone.trim(),
            transactionCode: cleanedCode,
          }),
        },
      );

      const data = await readResponse(response);

      setPaymentSubmitted(true);
      setPaymentStatus("PENDING");

      setMessage(
        data.message ||
          "Your payment details have been submitted. Waiting for ONEFORALL verification.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Payment details could not be submitted.",
      );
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

        <h1>
          {orderId
            ? "Complete your payment."
            : "Complete your order."}
        </h1>

        <p>A considered selection, prepared for your space.</p>
      </div>

      <div className="checkout-layout">
        <section className="checkout-form-section">
          {!orderId ? (
            <form onSubmit={handleSubmit}>
              <div className="checkout-section-heading">
                <span>01</span>
                <h2>Recipient information</h2>
              </div>

              <div className="checkout-fields">
                <label>
                  Recipient's full name

                  <input
                    type="text"
                    value={delivery.recipientName}
                    onChange={(event) =>
                      updateDelivery(
                        "recipientName",
                        event.target.value,
                      )
                    }
                    placeholder="Full name"
                    maxLength={100}
                    autoComplete="name"
                    required
                    disabled={loading}
                  />
                </label>

                <label>
                  Recipient's contact number

                  <input
                    type="tel"
                    value={delivery.recipientPhone}
                    onChange={(event) =>
                      updateDelivery(
                        "recipientPhone",
                        event.target.value,
                      )
                    }
                    placeholder="07XX XXX XXX"
                    autoComplete="tel"
                    required
                    disabled={loading}
                  />
                </label>
              </div>

              <div className="checkout-section-heading">
                <span>02</span>
                <h2>Delivery address</h2>
              </div>

              <div className="checkout-fields">
                <label>
                  County

                  <input
                    type="text"
                    value={delivery.deliveryCounty}
                    onChange={(event) =>
                      updateDelivery(
                        "deliveryCounty",
                        event.target.value,
                      )
                    }
                    placeholder="e.g. Nairobi"
                    maxLength={100}
                    autoComplete="address-level1"
                    required
                    disabled={loading}
                  />
                </label>

                <label>
                  Town or city

                  <input
                    type="text"
                    value={delivery.deliveryTown}
                    onChange={(event) =>
                      updateDelivery(
                        "deliveryTown",
                        event.target.value,
                      )
                    }
                    placeholder="e.g. Nairobi"
                    maxLength={100}
                    autoComplete="address-level2"
                    required
                    disabled={loading}
                  />
                </label>

                <label>
                  Estate or neighbourhood

                  <input
                    type="text"
                    value={delivery.deliveryArea}
                    onChange={(event) =>
                      updateDelivery(
                        "deliveryArea",
                        event.target.value,
                      )
                    }
                    placeholder="Estate or neighbourhood"
                    maxLength={150}
                    required
                    disabled={loading}
                  />
                </label>

                <label>
                  Street, building or house address

                  <input
                    type="text"
                    value={delivery.deliveryAddress}
                    onChange={(event) =>
                      updateDelivery(
                        "deliveryAddress",
                        event.target.value,
                      )
                    }
                    placeholder="Street, building or house"
                    maxLength={250}
                    autoComplete="street-address"
                    required
                    disabled={loading}
                  />
                </label>

                <label>
                  Apartment, floor or unit (optional)

                  <input
                    type="text"
                    value={delivery.deliveryApartment}
                    onChange={(event) =>
                      updateDelivery(
                        "deliveryApartment",
                        event.target.value,
                      )
                    }
                    placeholder="Apartment or unit number"
                    maxLength={100}
                    disabled={loading}
                  />
                </label>

                <label>
                  Nearby landmark

                  <input
                    type="text"
                    value={delivery.deliveryLandmark}
                    onChange={(event) =>
                      updateDelivery(
                        "deliveryLandmark",
                        event.target.value,
                      )
                    }
                    placeholder="A nearby recognisable place"
                    maxLength={200}
                    required
                    disabled={loading}
                  />
                </label>

                <label>
                  Additional delivery instructions (optional)

                  <textarea
                    value={delivery.deliveryInstructions}
                    onChange={(event) =>
                      updateDelivery(
                        "deliveryInstructions",
                        event.target.value,
                      )
                    }
                    placeholder="Helpful directions for the delivery team"
                    maxLength={500}
                    rows={3}
                    disabled={loading}
                  />
                </label>
              </div>

              <div className="checkout-section-heading">
                <span>03</span>
                <h2>M-PESA payment</h2>
              </div>

              <div className="checkout-fields">
                <label>
                  Your M-PESA phone number

                  <input
                    type="tel"
                    value={phone}
                    onChange={(event) =>
                      setPhone(event.target.value)
                    }
                    placeholder="07XX XXX XXX"
                    autoComplete="tel"
                    required
                    disabled={loading}
                  />
                </label>
              </div>

              <p className="checkout-payment-note">
                Enter the number you will use to make the Pochi
                payment. It can be different from the recipient's
                contact number.
              </p>

              <div className="payment-option">
                <div className="payment-option-icon">M</div>

                <div>
                  <strong>Pochi La Biashara</strong>
                  <p>Manual M-PESA payment</p>
                </div>

                <span className="payment-selected">Selected</span>
              </div>

              <p className="checkout-payment-note">
                After placing your order, you will receive the
                payment number and exact amount to pay.
              </p>

              <button
                type="submit"
                className="checkout-submit"
                disabled={loading || !POCHI_PHONE}
              >
                {loading ? "Creating order..." : "Place order"}
              </button>

              {!POCHI_PHONE && (
                <p className="checkout-payment-note">
                  Pochi payment is not configured yet. Please
                  contact the studio.
                </p>
              )}
            </form>
          ) : (
            <div className="checkout-message" role="status">
              <h2>Complete your Pochi payment</h2>

              {orderNumber && (
                <p>
                  <strong>Order:</strong> {orderNumber}
                </p>
              )}

              <div className="checkout-section-heading">
                <span>01</span>
                <h2>Payment details</h2>
              </div>

              <div className="payment-option">
                <div>
                  <strong>Pochi La Biashara</strong>
                  <p>ONEFORALL payment number</p>
                </div>
              </div>

              <p>
                <strong>Pay to:</strong> {POCHI_PHONE}
              </p>

              <p>
                <strong>Amount:</strong>{" "}
                {orderAmount !== null && Number.isFinite(orderAmount)
                  ? formatPrice(orderAmount)
                  : "Checking order total..."}
              </p>

              <div className="checkout-section-heading">
                <span>02</span>
                <h2>How to pay</h2>
              </div>

              <p>
                <strong>Using the M-PESA app:</strong>
              </p>

              <ol>
                <li>Open the M-PESA app.</li>
                <li>Select Pay.</li>
                <li>Select Pochi La Biashara.</li>
                <li>Enter the payment number shown above.</li>
                <li>Enter the exact order amount.</li>
                <li>Confirm the details and enter your M-PESA PIN.</li>
              </ol>

              <p>
                <strong>Alternatively, using USSD:</strong>
              </p>

              <ol>
                <li>Dial *334#.</li>
                <li>Select Pochi La Biashara.</li>
                <li>Select Send Money to Pochi La Biashara.</li>
                <li>Enter the payment number shown above.</li>
                <li>Enter the exact order amount.</li>
                <li>Confirm the details and enter your PIN.</li>
              </ol>

              {!paymentSubmitted ? (
                <form onSubmit={handlePaymentSubmit}>
                  <div className="checkout-section-heading">
                    <span>03</span>
                    <h2>Submit payment confirmation</h2>
                  </div>

                  <div className="checkout-fields">
                    <label>
                      M-PESA transaction code

                      <input
                        type="text"
                        value={transactionCode}
                        onChange={(event) =>
                          setTransactionCode(
                            event.target.value.toUpperCase(),
                          )
                        }
                        placeholder="e.g. QWE1234567"
                        maxLength={12}
                        autoComplete="off"
                        required
                        disabled={loading}
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="checkout-submit"
                    disabled={loading}
                  >
                    {loading
                      ? "Submitting..."
                      : "Submit payment details"}
                  </button>
                </form>
              ) : (
                <>
                  <div className="checkout-section-heading">
                    <span>03</span>
                    <h2>Payment verification</h2>
                  </div>

                  <p>
                    <strong>Payment status:</strong>{" "}
                    {paymentStatus || "PENDING"}
                  </p>

                  <p>
                    Your transaction details have been submitted.
                    ONEFORALL will verify the payment before
                    processing your order.
                  </p>

                  {paymentStatus === "PENDING" && (
                    <p>
                      <strong>Awaiting admin verification.</strong>
                      You can keep this page open while we check
                      your payment.
                    </p>
                  )}

                  {paymentStatus === "FAILED" && (
                    <p>
                      Your payment could not be verified. Please
                      contact the studio.
                    </p>
                  )}

                  {orderStatus && (
                    <p>Order status: {orderStatus}</p>
                  )}
                </>
              )}

              {message && <p>{message}</p>}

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
            Payment is confirmed only after verification by
            ONEFORALL.
          </p>
        </section>

        <aside className="checkout-summary">
          <span className="eyebrow">YOUR SELECTION</span>

          <h2>Order summary</h2>

          <div className="checkout-items">
            {cart.map((item) => (
              <div
                className="checkout-item"
                key={item.product.id}
              >
                <img
                  src={item.product.image}
                  alt={item.product.name}
                />

                <div className="checkout-item-info">
                  <strong>{item.product.name}</strong>

                  <span>Quantity: {item.quantity}</span>

                  <span>
                    {formatPrice(
                      item.product.price * item.quantity,
                    )}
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

          {orderAmount !== null && (
            <div className="checkout-grand-total">
              <span>Server-confirmed order total</span>
              <strong>{formatPrice(orderAmount)}</strong>
            </div>
          )}

          <p className="checkout-summary-note">
            Delivery fee is currently KSh 0. Final prices and
            stock are verified by the server.
          </p>

          <Link to="/cart" className="checkout-back">
            <ArrowLeft size={15} /> Return to bag
          </Link>
        </aside>
      </div>
    </main>
  );
}