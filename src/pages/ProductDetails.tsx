
import { Link, useParams } from "react-router-dom";
import { ShoppingBag, ArrowLeft } from "lucide-react";
import InnerHeader from "../Components/InnerHeader";
import { products, formatPrice } from "../data/products";
import { useCart } from "../context/CartContext";

export default function ProductDetails() {
  const { id } = useParams<{ id: string }>();
  const { addToCart } = useCart();

  const product = products.find((item) => item.id === id);

  if (!product) {
    return (
      <div className="page-container">
        <InnerHeader />

        <section className="product-not-found">
          <h1>Product not found</h1>
          <p>We couldn't find the product you're looking for.</p>
          <Link to="/shop" className="primary-button">
            Return to Shop
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="page-container">
      <InnerHeader />

      <section className="product-details">
        <Link to="/shop" className="back-to-shop">
          <ArrowLeft size={18} />
          Back to Shop
        </Link>

        <div className="product-details-layout">
          <div className="product-details-image">
            <img src={product.image} alt={product.name} />
          </div>

          <div className="product-details-info">
            <span className="product-category">
              {product.category}
            </span>

            <h1>{product.name}</h1>

            <h2 className="product-details-price">
              {formatPrice(product.price)}
            </h2>

            <p className="product-description">
              {product.description}
            </p>

            <button
              type="button"
              className="add-to-cart-button details-add-button"
              onClick={() => addToCart(product)}
            >
              <ShoppingBag size={20} />
              Add to Cart
            </button>

            <div className="product-extra-info">
              <p>Quality design, selected for ONEFORALL.</p>
              <p>Delivery details will be confirmed at checkout.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
