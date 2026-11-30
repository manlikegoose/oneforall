
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Lock, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../data/products";

export default function Checkout() {
  const { cart, subtotal } = useCart();
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Nairobi");
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage(
      "Checkout preview complete. Order creation and M-Pesa payments will be enabled when the backend is connected."
    );
  }

  if (cart.length === 0) {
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
        <h1>Complete your order.</h1>
        <p>A considered selection, prepared for your space.</p>
      </div>

      <div className="checkout-layout">
        <section className="checkout-form-section">
          <form onSubmit={handleSubmit}>
            <div className="checkout-section-heading">
              <span>01</span>
              <h2>Contact information</h2>
            </div>

            <div className="checkout-fields">
              <label>
                Full name
                <input
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Your full name"
                  required
                />
              </label>

              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </label>

              <label>
                Phone number
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+254 7XX XXX XXX"
                  required
                />
              </label>
            </div>

            <div className="checkout-section-heading">
              <span>02</span>
              <h2>Delivery information</h2>
            </div>

            <div className="checkout-fields">
              <label>
                Delivery address
                <textarea
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Building, street and area"
                  rows={3}
                  required
                />
              </label>

              <label>
                City
                <input
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  required
                />
              </label>
            </div>

            <div className="checkout-section-heading">
              <span>03</span>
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
              You will be able to complete payment securely through
              M-Pesa once ONEFORALL's payment service is connected.
            </p>

            <button type="submit" className="checkout-submit">
              Continue to order review
            </button>

            {message && (
              <p className="checkout-message" role="status">
                {message}
              </p>
            )}

            <p className="checkout-security">
              <Lock size={14} />
              Secure checkout will be enabled with the backend.
            </p>
          </form>
        </section>

        <aside className="checkout-summary">
          <span className="eyebrow">YOUR SELECTION</span>
          <h2>Order summary</h2>

          <div className="checkout-items">
            {cart.map((item) => (
              <div className="checkout-item" key={item.product.id}>
                <img
                  src={item.product.image}
                  alt={item.product.name}
                />
                <div className="checkout-item-info">
                  <strong>{item.product.name}</strong>
                  <span>Quantity: {item.quantity}</span>
                  <span>{formatPrice(item.product.price * item.quantity)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="checkout-total-row">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          <div className="checkout-total-row">
            <span>Delivery</span>
            <span>Calculated later</span>
          </div>

          <div className="checkout-grand-total">
            <span>Order subtotal</span>
            <strong>{formatPrice(subtotal)}</strong>
          </div>

          <p className="checkout-summary-note">
            Delivery charges and final order details will be confirmed
            by the studio.
          </p>

          <Link to="/cart" className="checkout-back">
            <ArrowLeft size={15} /> Return to bag
          </Link>
        </aside>
      </div>
    </main>
  );
}
