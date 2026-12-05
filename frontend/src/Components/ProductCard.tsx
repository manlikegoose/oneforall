
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import type { Product } from "../data/products";
import { formatPrice } from "../data/products";

type Props = {
  product: Product;
};

export default function ProductCard({ product }: Props) {
  const { addToCart } = useCart();

  return (
    <article
      style={{
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
        color: "#25231f",
      }}
    >
      <Link
        to={`/product/${product.id}`}
        style={{ color: "inherit", textDecoration: "none" }}
      >
        <div
          style={{
            width: "100%",
            aspectRatio: "4 / 5",
            background: "#eeeae3",
            overflow: "hidden",
          }}
        >
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              style={{
                display: "block",
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div style={{ padding: 20 }}>Image coming soon</div>
          )}
        </div>

        <div style={{ paddingTop: 14 }}>
          <p style={{ margin: "0 0 6px", fontSize: 12, color: "#777" }}>
            {product.category}
          </p>
          <h3 style={{ margin: "0 0 8px", fontSize: 17 }}>
            {product.name}
          </h3>
          <p style={{ margin: 0 }}>{formatPrice(product.price)}</p>
        </div>
      </Link>

      <button
        type="button"
        onClick={() => addToCart(product)}
        style={{
          marginTop: 14,
          padding: "12px 16px",
          background: "#25231f",
          color: "#fff",
          border: 0,
          cursor: "pointer",
        }}
      >
        Add to cart
      </button>
    </article>
  );
}
