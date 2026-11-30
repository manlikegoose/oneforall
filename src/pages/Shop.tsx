
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { categories, products } from "../data/products";
import ProductCard from "../Components/ProductCard";

export default function Shop() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "All" ||
        product.category === activeCategory;

      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, search]);

  return (
    <main className="shop-page">
      <div className="shop-heading">
        <p className="eyebrow">THE ONEFORALL COLLECTION</p>
        <h1>Discover the collection.</h1>
        <p>
          Art, objects, furniture and thoughtful design for
          spaces that tell a story.
        </p>
      </div>

      <div className="shop-controls">
        <div className="category-filters">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={
                activeCategory === category
                  ? "filter-button active"
                  : "filter-button"
              }
            >
              {category}
            </button>
          ))}
        </div>

        <label className="shop-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products..."
          />
        </label>
      </div>

      <p className="results-count">
        {filteredProducts.length} products
      </p>

      {filteredProducts.length > 0 ? (
        <div className="product-grid shop-product-grid">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No products found</h2>
          <p>Try another search or choose a different category.</p>
          <button
            className="primary-button"
            onClick={() => {
              setSearch("");
              setActiveCategory("All");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </main>
  );
}
