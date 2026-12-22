
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}`;

type Product = {
  id: string;
  name: string;
  price: string;
  stock: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  featured: boolean;
  discipline: { name: string };
  category: { name: string } | null;
  images: { url: string; isCover: boolean }[];
};

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadProducts() {
    try {
      setLoading(true);

      const response = await fetch(`${API}/api/admin/products`, {
        credentials: "include",
      });

      if (!response.ok) throw new Error("Could not load products.");

      const data = await response.json();
      setProducts(data.products);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  async function updateStatus(product: Product, status: Product["status"]) {
    if (!window.confirm(`Change ${product.name} to ${status}?`)) return;

    try {
      const response = await fetch(`${API}/api/admin/products/${product.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) throw new Error("Could not update product.");

      await loadProducts();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed.");
    }
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Permanently delete "${product.name}"?\n\nThis action cannot be undone. Products with order history must be archived instead.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(product.id);

      const response = await fetch(
        `${API}/api/admin/products/${product.id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Could not delete product.");
      }

      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  }

  const visibleProducts =
    filter === "ALL"
      ? products
      : products.filter((product) => product.status === filter);

  if (loading) return <p>Loading products...</p>;

  return (
    <div className="admin-products">
      <div className="admin-page-heading">
        <p className="admin-eyebrow">CHAPTER 02 — COLLECTION</p>
        <h1>Product catalogue.</h1>
        <p>Manage the objects and materials in your collection.</p>
      </div>

      <div className="admin-products-toolbar">
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="ALL">All products</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Drafts</option>
          <option value="ARCHIVED">Archived</option>
        </select>

        <Link to="/admin/products/new" className="admin-add-button">
          + Add product
        </Link>
      </div>

      {error && <p>{error}</p>}

      <div className="admin-product-list">
        {visibleProducts.map((product) => (
          <article className="admin-product-row" key={product.id}>
            {product.images[0] ? (
              <img
                src={
                  product.images.find((image) => image.isCover)?.url ??
                  product.images[0].url
                }
                alt={product.name}
              />
            ) : (
              <div className="admin-product-placeholder">No image</div>
            )}

            <div className="admin-product-info">
              <h3>{product.name}</h3>
              <p>
                {product.discipline.name} ·{" "}
                {product.category?.name ?? "Uncategorised"}
              </p>
              <strong>
                KSh {Number(product.price).toLocaleString("en-KE")}
              </strong>
              <small>Stock: {product.stock}</small>
            </div>

            <div className="admin-product-actions">
              <span className={`admin-status ${product.status.toLowerCase()}`}>
                {product.status}
              </span>

              <Link to={`/admin/products/${product.id}/edit`}>Edit</Link>

              {product.status !== "PUBLISHED" && (
                <button onClick={() => updateStatus(product, "PUBLISHED")}>
                  Publish
                </button>
              )}

              {product.status !== "ARCHIVED" && (
                <button onClick={() => updateStatus(product, "ARCHIVED")}>
                  Archive
                </button>
              )}

              {product.status === "ARCHIVED" && (
                <button onClick={() => updateStatus(product, "DRAFT")}>
                  Restore
                </button>
              )}

              <button
                type="button"
                className="admin-delete-button"
                disabled={deletingId === product.id}
                onClick={() => deleteProduct(product)}
              >
                {deletingId === product.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </article>
        ))}

        {visibleProducts.length === 0 && (
          <p>No products in this collection yet.</p>
        )}
      </div>
    </div>
  );
}
