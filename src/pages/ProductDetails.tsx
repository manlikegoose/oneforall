
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Minus, Plus, ShoppingBag } from "lucide-react";
import { products, formatPrice } from "../data/products";
import { useCart } from "../context/CartContext";

export default function ProductDetails() {
  const { id } = useParams<{ id: string }>();
  const product = products.find((item) => item.id === id);
  const { addToCart } = useCart();

  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [added, setAdded] = useState(false);

  if (!product) {
    return (
      <main className="empty-state product-not-found">
        <h1>Piece not found.</h1>
        <p>This piece may have been moved from the collection.</p>
        <Link to="/shop" className="primary-button">
          Return to collection
        </Link>
      </main>
    );
  }

  const images = [product.image];

  function handleAddToCart() {
    if (!product) return;

    for (let i = 0; i < quantity; i++) {
      addToCart(product);
    }

    setAdded(true);
  }

  return (
    <main className="product-detail-page">
      <Link to="/shop" className="back-to-shop">
        <ArrowLeft size={16} /> Back to collection
      </Link>

      <section className="product-detail-layout">
        <div className="product-gallery">
          <div className="product-main-image">
            <img
              src={images[selectedImage]}
              alt={product.name}
            />
          </div>

          <div className="product-thumbnails">
            {images.map((image, index) => (
              <button
                key={index}
                className={selectedImage === index ? "thumbnail-active" : ""}
                onClick={() => setSelectedImage(index)}
                aria-label={`View product image ${index + 1}`}
              >
                <img src={image} alt="" />
              </button>
            ))}
          </div>
        </div>

        <div className="product-information">
          <span className="eyebrow">{product.category}</span>

          <h1>{product.name}</h1>

          <p className="product-detail-price">
            {formatPrice(product.price)}
          </p>

          <div className="product-description">
            <p>{product.description}</p>
          </div>

          <div className="product-meta">
            <div>
              <span>COLLECTION</span>
              <p>ONEFORALL Objects</p>
            </div>
            <div>
              <span>AVAILABILITY</span>
              <p>Contact studio for availability</p>
            </div>
          </div>

          <div className="product-quantity">
            <span>QUANTITY</span>

            <div className="quantity-control">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                aria-label="Decrease quantity"
              >
                <Minus size={15} />
              </button>

              <span>{quantity}</span>

              <button
                onClick={() => setQuantity(quantity + 1)}
                aria-label="Increase quantity"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>

          <button
            className="product-add-button"
            onClick={handleAddToCart}
          >
            <ShoppingBag size={17} />
            {added ? "Added to collection bag" : "Add to bag"}
          </button>

          {added && (
            <p className="product-added-message" role="status">
              This piece has been added to your bag.
            </p>
          )}

          <p className="product-detail-note">
            For product enquiries, specifications and delivery
            arrangements, contact the ONEFORALL studio.
          </p>
        </div>
      </section>
    </main>
  );
}
