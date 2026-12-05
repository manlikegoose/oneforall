
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ShoppingBag, ArrowLeft, Minus, Plus } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../data/products";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/products`;

type ApiProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string | number;
  stock: number;
  discipline?: { name: string };
  category?: { name: string } | null;
  images?: {
    id: string;
    url: string;
    altText?: string;
    isCover: boolean;
    position: number;
  }[];
};

export default function ProductDetails() {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [selectedImage, setSelectedImage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API}/${id}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Product could not be found.");
        }

        if (active) {
          setProduct(data.product);

          const images = data.product.images ?? [];
          const cover =
            images.find((image: ApiProduct["images"] extends (infer T)[] | undefined ? T : never) => image.isCover) ??
            images[0];

          setSelectedImage(cover?.url ?? "");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Something went wrong."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (id) loadProduct();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <main className="product-detail-page"><p>Loading product...</p></main>;
  }

  if (error || !product) {
    return (
      <main className="product-detail-page">
        <h1>Product unavailable</h1>
        <p>{error || "This product could not be found."}</p>
        <Link to="/shop">Return to collection</Link>
      </main>
    );
  }

  const images = [...(product.images ?? [])].sort(
    (a, b) => a.position - b.position
  );

  const handleAddToCart = () => {
    const cartProduct = {
      id: product.id,
      name: product.name,
      category: product.category?.name ?? product.discipline?.name ?? "Collection",
      price: Number(product.price),
      image: selectedImage || images[0]?.url || "",
      description: product.description,
    };

    for (let i = 0; i < quantity; i++) {
      addToCart(cartProduct);
    }

    setAdded(true);
  };

  return (
    <main className="product-detail-page">
      <div className="product-detail-breadcrumb">
        <Link to="/shop">
          <ArrowLeft size={16} /> Back to collection
        </Link>
      </div>

      <div className="product-detail-layout">
        <section className="product-gallery">
          <div className="product-main-image">
            {selectedImage ? (
              <img src={selectedImage} alt={product.name} />
            ) : (
              <div className="product-image-placeholder">
                Image coming soon
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="product-thumbnail-list">
              {images.map((image) => (
                <button
                  key={image.id}
                  className={selectedImage === image.url ? "selected" : ""}
                  onClick={() => setSelectedImage(image.url)}
                  aria-label={`View ${image.altText || "product image"}`}
                >
                  <img src={image.url} alt={image.altText || product.name} />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="product-information">
          <span className="product-eyebrow">
            {product.category?.name ?? product.discipline?.name ?? "ONEFORALL COLLECTION"}
          </span>

          <h1>{product.name}</h1>

          <p className="product-detail-price">
            {formatPrice(Number(product.price))}
          </p>

          <div className="product-detail-description">
            {product.description}
          </div>

          <div className="product-stock">
            {product.stock > 0
              ? "Available for purchase"
              : "Currently unavailable"}
          </div>

          {product.stock > 0 && (
            <>
              <div className="product-quantity">
                <span>Quantity</span>

                <div className="quantity-control">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={16} />
                  </button>

                  <span>{quantity}</span>

                  <button
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stock, q + 1))
                    }
                    disabled={quantity >= product.stock}
                    aria-label="Increase quantity"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              <button
                className="product-add-button"
                onClick={handleAddToCart}
              >
                <ShoppingBag size={18} />
                Add to cart — {formatPrice(Number(product.price) * quantity)}
              </button>

              {added && (
                <p className="product-added-message">
                  Added to your cart successfully.
                </p>
              )}
            </>
          )}

          <div className="product-detail-note">
            Carefully selected for considered spaces.
          </div>
        </section>
      </div>
    </main>
  );
}
