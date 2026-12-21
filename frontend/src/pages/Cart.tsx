
import { Link } from "react-router-dom";
import { Trash2, Plus, Minus, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../data/products";

export default function Cart() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    clearCart,
    subtotal,
  } = useCart();

  return (
    <div className="page-container cart-page-container">
      <section className="cart-page">
        <div className="cart-page-heading">
          <div>
            <p className="cart-eyebrow">ONEFORALL COLLECTION</p>
            <h1>Your Shopping Cart</h1>
          </div>

          <span className="cart-count">
            {cart.length} {cart.length === 1 ? "item" : "items"}
          </span>
        </div>

        {cart.length === 0 ? (
          <div className="empty-cart">
            <div className="empty-cart-icon">
              <ShoppingBag size={34} strokeWidth={1.5} />
            </div>

            <h2>Your cart is empty</h2>
            <p>Discover something special for your space.</p>

            <Link to="/shop" className="primary-button">
              Explore Shop
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items">
              <div className="cart-items-heading">
                <h2>Your Items</h2>
                <span>
                  {cart.length} {cart.length === 1 ? "product" : "products"}
                </span>
              </div>

              <div className="cart-items-list">
                {cart.map((item) => {
                  const stockLimit =
                    typeof item.product.stock === "number"
                      ? Math.max(0, item.product.stock)
                      : Infinity;

                  const isAtStockLimit =
                    item.quantity >= stockLimit;

                  return (
                    <div className="cart-item" key={item.product.id}>
                      <div className="cart-item-image">
                        {item.product.image ? (
                          <img
                            src={item.product.image}
                            alt={item.product.name}
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <ShoppingBag size={32} />
                        )}
                      </div>

                      <div className="cart-item-info">
                        <h3>{item.product.name}</h3>

                        <p className="cart-item-unit-price">
                          {formatPrice(item.product.price)}
                        </p>

                        <div className="quantity-controls">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.product.id,
                                item.quantity - 1
                              )
                            }
                            disabled={item.quantity <= 1}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={15} />
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.product.id,
                                item.quantity + 1
                              )
                            }
                            disabled={isAtStockLimit}
                            aria-label="Increase quantity"
                          >
                            <Plus size={15} />
                          </button>
                        </div>

                        {Number.isFinite(stockLimit) && (
                          <small className="cart-stock">
                            {stockLimit > 0
                              ? `${stockLimit} available`
                              : "Out of stock"}
                          </small>
                        )}

                        <strong className="cart-item-total">
                          {formatPrice(
                            item.product.price * item.quantity
                          )}
                        </strong>
                      </div>

                      <button
                        type="button"
                        className="remove-item"
                        onClick={() =>
                          removeFromCart(item.product.id)
                        }
                        aria-label={`Remove ${item.product.name}`}
                      >
                        <Trash2 size={17} />
                        <span>Remove</span>
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="cart-items-footer">
                <Link to="/shop" className="continue-shopping">
                  Continue Shopping
                </Link>

                <button
                  type="button"
                  className="clear-cart-button"
                  onClick={clearCart}
                >
                  Clear Cart
                </button>
              </div>
            </div>

            <aside className="cart-summary">
              <div className="cart-summary-heading">
                <p className="cart-eyebrow">YOUR ORDER</p>
                <h2>Order Summary</h2>
              </div>

              <div className="summary-row">
                <span>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>

              <div className="summary-row">
                <span>Delivery</span>
                <span className="delivery-note">
                  Calculated at checkout
                </span>
              </div>

              <div className="summary-total">
                <span>Total</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>

              <Link
                to="/checkout"
                className="checkout-button"
              >
                Proceed to Checkout
              </Link>

              <p className="cart-summary-note">
                Delivery charges will be confirmed at checkout.
              </p>
            </aside>
          </div>
        )}
      </section>
    </div>
  );
}
