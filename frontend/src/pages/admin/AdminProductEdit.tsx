
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import AdminProductImages from "./AdminProductImages";
import "./admin.css"

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin`;

type Discipline = {
  id: string;
  name: string;
};

type Category = {
  id: string;
  name: string;
  disciplineId: string;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string | number;
  stock: number;
  featured: boolean;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  disciplineId: string;
  categoryId: string | null;
  images?: {
    id: string;
    url: string;
    altText?: string | null;
    isCover: boolean;
    position: number;
  }[];
};

export default function AdminProductEdit() {
  const { id } = useParams();


  const [product, setProduct] = useState<Product | null>(null);
  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [disciplineId, setDisciplineId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [featured, setFeatured] = useState(false);
  const [status, setStatus] = useState<Product["status"]>("DRAFT");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const [productResponse, disciplineResponse, categoryResponse] =
          await Promise.all([
            fetch(`${API}/products/${id}`, { credentials: "include" }),
            fetch(`${API}/disciplines`, { credentials: "include" }),
            fetch(`${API}/categories`, { credentials: "include" }),
          ]);

        const productData = await productResponse.json();
        const disciplineData = await disciplineResponse.json();
        const categoryData = await categoryResponse.json();

        if (
          !productResponse.ok ||
          !disciplineResponse.ok ||
          !categoryResponse.ok
        ) {
          throw new Error(
            productData.message || "Could not load product information."
          );
        }

        const loadedProduct = productData.product ?? productData;

        setProduct(loadedProduct);
        setDisciplines(disciplineData.disciplines ?? []);
        setCategories(categoryData.categories ?? []);

        setName(loadedProduct.name);
        setSlug(loadedProduct.slug);
        setDescription(loadedProduct.description);
        setPrice(String(loadedProduct.price));
        setStock(String(loadedProduct.stock));
        setDisciplineId(loadedProduct.disciplineId);
        setCategoryId(loadedProduct.categoryId ?? "");
        setFeatured(loadedProduct.featured);
        setStatus(loadedProduct.status);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load product."
        );
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [id]);

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API}/products/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim(),
          price: Number(price),
          stock: Number(stock),
          disciplineId,
          categoryId: categoryId || null,
          featured,
          status,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update product.");
      }

      setSuccess("Product updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update product."
      );
    } finally {
      setSaving(false);
    }
  }

  const availableCategories = categories.filter(
    (category) => category.disciplineId === disciplineId
  );

  if (loading) {
    return <div className="admin-page">Loading product...</div>;
  }

  if (!product) {
    return (
      <div className="admin-page">
        <p className="admin-error">{error || "Product not found."}</p>
        <Link to="/admin/products">Back to products</Link>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <p className="admin-eyebrow">CATALOGUE MANAGEMENT</p>
          <h1>Edit product</h1>
          <p>{product.name}</p>
        </div>

        <Link to="/admin/products" className="admin-button secondary">
          Back to products
        </Link>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {success && <p className="admin-success" role="status">{success}</p>}

      <form className="admin-form" onSubmit={handleSubmit}>
        <div className="admin-form-section">
          <h2>Product details</h2>

          <label>
            Product name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </label>

          <label>
            URL slug
            <input
              value={slug}
              onChange={(event) => setSlug(generateSlug(event.target.value))}
              required
            />
          </label>

          <label>
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={6}
              required
            />
          </label>
        </div>

        <div className="admin-form-section">
          <h2>Classification</h2>

          <label>
            Discipline
            <select
              value={disciplineId}
              onChange={(event) => {
                setDisciplineId(event.target.value);
                setCategoryId("");
              }}
              required
            >
              {disciplines.map((discipline) => (
                <option key={discipline.id} value={discipline.id}>
                  {discipline.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Category
            <select
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">No category</option>
              {availableCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="admin-form-section">
          <h2>Pricing and inventory</h2>

          <label>
            Price (KSh)
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              required
            />
          </label>

          <label>
            Stock quantity
            <input
              type="number"
              min="0"
              step="1"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              required
            />
          </label>

          <label>
            Product status
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as Product["status"])
              }
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>

          <label className="admin-checkbox">
            <input
              type="checkbox"
              checked={featured}
              onChange={(event) => setFeatured(event.target.checked)}
            />
            Feature this product
          </label>
        </div>

        <button type="submit" className="admin-button" disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </button>
      </form>

      <div className="admin-form-section">
        <h2>Product photography</h2>
        <AdminProductImages
          productId={product.id}
          initialImages={product.images ?? []}
        />
      </div>
    </div>
  );
}
