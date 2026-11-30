
import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import type { Product } from "../data/products";
import { formatPrice } from "../data/products";
import { useCart } from "../context/CartContext";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();

  return (
    <article className="product-card">
      <Link
        to={`/product/${product.id}`}
        className="product-image-link"
      >
        <div className="product-image">
          <img src={product.image} alt={product.name} />
        </div>
      </Link>

      <div className="product-card-info">
        <span className="product-category">
          {product.category}
        </span>

        <Link to={`/product/${product.id}`}>
          <h3>{product.name}</h3>
        </Link>

        <div className="product-card-bottom">
          <strong>{formatPrice(product.price)}</strong>

          <button
            type="button"
            className="add-to-cart-button"
            onClick={() => addToCart(product)}
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingBag size={18} />
            Add
          </button>
        </div>
      </div>
    </article>
  );
}
