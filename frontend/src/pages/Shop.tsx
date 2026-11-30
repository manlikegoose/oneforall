
import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { products } from "../data/products";
import ProductCard from "../Components/ProductCard";

export default function Shop() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");

  const categories = [
    "All",
    "Art",
    "Furniture",
    "Lighting",
    "Decor",
  ];

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.description.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "All" || product.category === category;

      return matchesSearch && matchesCategory;
    });

    if (sort === "price-low") {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sort === "price-high") {
      result = [...result].sort((a, b) => b.price - a.price);
    } else if (sort === "name") {
      result = [...result].sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    }

    return result;
  }, [search, category, sort]);

  return (
    <main className="shop-page">
      <section className="shop-intro">
        <span className="eyebrow">ONEFORALL COLLECTION</span>
        <h1>Objects for considered spaces.</h1>
        <p>
          A considered collection of art, furniture, lighting and
          objects selected for the spaces we inhabit.
        </p>
      </section>

      <section className="shop-controls">
        <div className="shop-categories">
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? "category-active" : ""}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="shop-tools">
          <div className="shop-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search collection..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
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
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="name">Name</option>
            </select>
          </div>
        </div>
      </section>

      <section className="shop-results">
        <div className="shop-results-heading">
          <span>THE COLLECTION</span>
          <span>{filteredProducts.length} pieces</span>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>No pieces found.</h2>
            <p>Try another search or collection category.</p>
            <button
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
