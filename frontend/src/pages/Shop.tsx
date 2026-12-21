
import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../Components/ProductCard";
import type { Product } from "../data/products";

const API = `${
  import.meta.env.VITE_API_URL || "http://localhost:5000"
}/api/products`;

type ApiProduct = {
  id: string;
  name: string;
  description: string;
  price: string | number;
  featured: boolean;
  status: string;
  discipline?: {
    name: string;
    slug: string;
  };
  category?: { name: string } | null;
  images?: {
    id: string;
    url: string;
    isCover: boolean;
    position: number;
  }[];
};

export default function Shop() {
  const [searchParams] = useSearchParams();
  const discipline =
    searchParams.get("discipline")?.toLowerCase() ?? "";

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Reset filters when switching departments.
  useEffect(() => {
    setCategory("All");
    setSearch("");
    setSort("featured");
  }, [discipline]);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoading(true);
      setError("");

      try {
        const url = new URL(API);

        if (discipline) {
          url.searchParams.set("discipline", discipline);
        }

        const response = await fetch(url.toString());
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load products.");
        }

        const mappedProducts: Product[] = (
          data.products ?? []
        ).map((item: ApiProduct) => {
          const cover =
            item.images?.find((image) => image.isCover) ??
            [...(item.images ?? [])].sort(
              (a, b) => a.position - b.position
            )[0];

          return {
            id: item.id,
            name: item.name,
            category: item.category?.name ?? "Collection",
            price: Number(item.price),
            image: cover?.url ?? "",
            description: item.description,
            featured: item.featured,
          };
        });

        if (active) {
          setProducts(mappedProducts);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load products."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, [discipline]);

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(products.map((product) => product.category))
      ).filter((item) => item !== "Collection"),
    ],
    [products]
  );

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    let result = products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(term) ||
        product.description.toLowerCase().includes(term);

      const matchesCategory =
        category === "All" || product.category === category;

      return matchesSearch && matchesCategory;
    });

    if (sort === "featured") {
      result = [...result].sort(
        (a, b) => Number(b.featured) - Number(a.featured)
      );
    } else if (sort === "price-low") {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sort === "price-high") {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (sort === "name") {
      result = [...result].sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }

    return result;
  }, [products, search, category, sort]);

  const heading = discipline
    ? discipline.charAt(0).toUpperCase() + discipline.slice(1)
    : "The collection";

  return (
    <main className="shop-page">
      <section className="shop-results">
        <div className="shop-results-heading">
          <div>
            <span>ONEFORALL / COLLECTION</span>
            <h1>{heading}</h1>
          </div>

          <span>
            {filteredProducts.length}{" "}
            {filteredProducts.length === 1 ? "piece" : "pieces"}
          </span>
        </div>

        <section className="shop-controls">
          {categories.length > 1 && (
            <div className="shop-categories">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={
                    category === item ? "category-active" : ""
                  }
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          )}

          <div className="shop-tools">
            <div className="shop-search">
              <Search size={17} />

              <input
                type="search"
                placeholder="Search collection..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search products"
              />
            </div>

            <div className="shop-sort">
              <SlidersHorizontal size={17} />

              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                aria-label="Sort products"
              >
                <option value="featured">Featured</option>
                <option value="price-low">
                  Price: low to high
                </option>
                <option value="price-high">
                  Price: high to low
                </option>
                <option value="name">Name</option>
              </select>
            </div>
          </div>
        </section>

        {loading ? (
          <p>Loading the collection...</p>
        ) : error ? (
          <div className="empty-state">
            <h2>Collection unavailable.</h2>
            <p>{error}</p>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>No pieces found.</h2>

            <p>
              {products.length === 0
                ? "There are no published products in this collection yet."
                : "Try another search or category."}
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={() => {
                setSearch("");
                setCategory("All");
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
