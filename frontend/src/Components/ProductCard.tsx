
import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import type { Product } from "../data/products";
import { formatPrice } from "../data/products";

type Props = {
  product: Product;
};

export default function ProductCard({ product }: Props) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  function handleAddToCart() {
    addToCart(product);
    setAdded(true);

    window.setTimeout(() => {
      setAdded(false);
    }, 1800);
  }

  return (
    <article className="product-card">
      <Link
        to={`/product/${product.id}`}
        className="product-card-link"
        aria-label={`View ${product.name}`}
      >
        <div className="product-card-image">
          {product.image && !imageFailed ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="product-card-placeholder">
              <ShoppingBag size={30} strokeWidth={1.2} />
              <span>ONEFORALL</span>
              <small>Image coming soon</small>
            </div>
          )}

          {product.featured && (
            <span className="product-featured-label">
              Featured
            </span>
          )}
        </div>

        <div className="product-card-info">
          <p className="product-card-category">
            {product.category}
          </p>

          <h3>{product.name}</h3>

          <p className="product-card-price">
            {formatPrice(product.price)}
          </p>
        </div>
      </Link>

      <button
        type="button"
        className={`product-card-button ${
          added ? "product-card-button-added" : ""
        }`}
        onClick={handleAddToCart}
        aria-label={`Add ${product.name} to cart`}
      >
        {added ? (
          <>
            <Check size={16} />
            Added to cart
          </>
        ) : (
          <>
            <ShoppingBag size={16} />
            Add to cart
          </>
        )}
      </button>
    </article>
  );
}
