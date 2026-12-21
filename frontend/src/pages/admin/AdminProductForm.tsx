
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ImagePlus, PackagePlus, CheckCircle2 } from "lucide-react";
import AdminProductImages from "./AdminProductImages";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin`;

type Discipline = {
  id: string;
  name: string;
  slug: string;
};

type Category = {
  id: string;
  name: string;
  disciplineId: string;
};

type CreatedProduct = {
  id: string;
  name: string;
};

export default function AdminProductForm() {
  const navigate = useNavigate();

  const [disciplines, setDisciplines] = useState<Discipline[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [product, setProduct] = useState<CreatedProduct | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [disciplineId, setDisciplineId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [featured, setFeatured] = useState(false);
  const [slugEdited, setSlugEdited] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadCatalogue() {
      try {
        const [disciplineResponse, categoryResponse] = await Promise.all([
          fetch(`${API}/disciplines`, { credentials: "include" }),
          fetch(`${API}/categories`, { credentials: "include" }),
        ]);

        if (!disciplineResponse.ok || !categoryResponse.ok) {
          throw new Error("Could not load the product catalogue.");
        }

        const disciplineData = await disciplineResponse.json();
        const categoryData = await categoryResponse.json();

        const loadedDisciplines = disciplineData.disciplines ?? [];
        setDisciplines(loadedDisciplines);
        setCategories(categoryData.categories ?? []);

        if (loadedDisciplines.length > 0) {
          setDisciplineId(loadedDisciplines[0].id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load catalogue.");
      }
    }

    loadCatalogue();
  }, []);

  function generateSlug(value: string) {
    return value.toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!disciplineId) {
      setError("Please select a discipline.");
      return;
    }

    if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
      setError("Enter a valid product price.");
      return;
    }

    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) {
      setError("Stock must be a whole number of zero or more.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API}/products`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim() || generateSlug(name),
          description: description.trim(),
          price: Number(price),
          stock: Number(stock),
          disciplineId,
          categoryId: categoryId || null,
          featured,
          status: "DRAFT",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not create product.");
      }

      const createdProduct = data.product ?? data;

      if (!createdProduct.id) {
        throw new Error("Product was created, but its ID was not returned.");
      }

      setProduct({
        id: createdProduct.id,
        name: createdProduct.name ?? name,
      });

      setSuccess("Product created successfully. Now add its photography.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const availableCategories = categories.filter(
    (category) => category.disciplineId === disciplineId
  );

  return (
    <div className="admin-page catalogue-editor">
      <div className="catalogue-topline">
        <Link to="/admin/products" className="catalogue-back">
          <ArrowLeft size={16} /> Back to products
        </Link>
        <span>ONEFORALL / COLLECTION</span>
      </div>

      <header className="catalogue-heading">
        <div>
          <p className="admin-eyebrow">CATALOGUE MANAGEMENT · CHAPTER 01</p>
          <h1>{product ? "Product photography" : "Create a product"}</h1>
          <p>
            {product
              ? `Complete the visual presentation for ${product.name}.`
              : "Introduce a new piece to the ONEFORALL collection."}
          </p>
        </div>
        <div className="catalogue-heading-icon">
          {product ? <ImagePlus size={25} /> : <PackagePlus size={25} />}
        </div>
      </header>

      {error && <div className="catalogue-alert error">{error}</div>}
      {success && <div className="catalogue-alert success"><CheckCircle2 size={17} /> {success}</div>}

      {!product ? (
        <form className="catalogue-form" onSubmit={handleSubmit}>
          <section className="catalogue-section">
            <div className="catalogue-section-heading">
              <span>01</span>
              <div>
                <h2>Product details</h2>
                <p>The essential information about this piece.</p>
              </div>
            </div>

            <div className="catalogue-fields">
              <label className="catalogue-field full">
                <span>Product name</span>
                <input
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (!slugEdited) setSlug(generateSlug(event.target.value));
                  }}
                  placeholder="e.g. Sculptural Oak Side Table"
                  required
                />
              </label>

              <label className="catalogue-field full">
                <span>URL slug</span>
                <input
                  value={slug}
                  onChange={(event) => {
                    setSlugEdited(true);
                    setSlug(generateSlug(event.target.value));
                  }}
                  placeholder="sculptural-oak-side-table"
                  required
                />
                <small>Used in the product's web address.</small>
              </label>

              <label className="catalogue-field full">
                <span>Description</span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={6}
                  placeholder="Describe the piece, its materials, details and provenance..."
                  required
                />
              </label>
            </div>
          </section>

          <section className="catalogue-section">
            <div className="catalogue-section-heading">
              <span>02</span>
              <div>
                <h2>Classification</h2>
                <p>Place this piece within the collection.</p>
              </div>
            </div>

            <div className="catalogue-fields two">
              <label className="catalogue-field">
                <span>Discipline</span>
                <select
                  value={disciplineId}
                  onChange={(event) => {
                    setDisciplineId(event.target.value);
                    setCategoryId("");
                  }}
                  required
                >
                  <option value="">Select discipline</option>
                  {disciplines.map((discipline) => (
                    <option key={discipline.id} value={discipline.id}>
                      {discipline.name}
                    </option>
                  ))}
                </select>
              </label>

<label className="catalogue-field">
  <span>
    {disciplines.find((item) => item.id === disciplineId)?.slug === "architecture"
      ? "Architecture category"
      : "Category (optional)"}
  </span>

  <select
    value={categoryId}
    onChange={(event) => setCategoryId(event.target.value)}
    disabled={availableCategories.length === 0}
  >
    <option value="">
      {availableCategories.length > 0
        ? "Select category"
        : "No categories for this department"}
    </option>

    {availableCategories.map((category) => (
      <option key={category.id} value={category.id}>
        {category.name}
      </option>
    ))}
  </select>
</label>
            </div>
          </section>

          <section className="catalogue-section">
            <div className="catalogue-section-heading">
              <span>03</span>
              <div>
                <h2>Pricing and inventory</h2>
                <p>Set the commercial details for this piece.</p>
              </div>
            </div>

            <div className="catalogue-fields two">
              <label className="catalogue-field">
                <span>Price (KSh)</span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="0.00"
                  required
                />
              </label>

              <label className="catalogue-field">
                <span>Stock quantity</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={stock}
                  onChange={(event) => setStock(event.target.value)}
                  required
                />
              </label>
            </div>

            <label className="catalogue-featured">
              <input
                type="checkbox"
                checked={featured}
                onChange={(event) => setFeatured(event.target.checked)}
              />
              <span>
                <strong>Feature in the collection</strong>
                <small>Give this piece a featured position in the shop.</small>
              </span>
            </label>
          </section>

          <div className="catalogue-submit">
            <p>Your product will be saved as a draft until published.</p>
            <button
              type="submit"
              className="admin-button"
              disabled={loading || disciplines.length === 0}
            >
              {loading ? "Creating product..." : "Create product"}
            </button>
          </div>

          {disciplines.length === 0 && (
            <p className="catalogue-alert error">
              No disciplines found. Check that the catalogue seed completed.
            </p>
          )}
        </form>
      ) : (
        <section className="catalogue-section catalogue-photography">
          <div className="catalogue-section-heading">
            <span>04</span>
            <div>
              <h2>Product photography</h2>
              <p>Upload images, select a cover and arrange the gallery.</p>
            </div>
          </div>

          <AdminProductImages productId={product.id} />

          <div className="catalogue-submit">
            <p>Photography saved separately from product details.</p>
            <button
              type="button"
              className="admin-button"
              onClick={() => navigate("/admin/products")}
            >
              Finish and return to products
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
