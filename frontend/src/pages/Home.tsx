import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import ProductCard from "../Components/ProductCard";
import type { Product } from "../data/products";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/products`;

type ApiProduct = {
  id: string;
  name: string;
  description: string;
  price: string | number;
  featured: boolean;
  discipline?: { name: string };
  category?: { name: string } | null;
  images?: {
    id: string;
    url: string;
    isCover: boolean;
    position: number;
  }[];
};

const categories = [
  {
    name: "Art",
    description: "Artwork and creative expression",
    image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=900",
    link: "/shop?discipline=art",
  },
  {
    name: "Interiors",
    description: "Furniture and considered spaces",
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900",
    link: "/shop?discipline=interiors",
  },
  {
    name: "Architecture",
    description: "Ideas, drawings and design concepts",
    image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900",
    link: "/shop?discipline=architecture",
  },
  {
    name: "Services",
    description: "Professional design services",
    image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900",
    link: "/services",
  },
];

function Home() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);

  useEffect(() => {
    let active = true;

    async function loadFeatured() {
      try {
        const response = await fetch(`${API}?featured=true`);
        if (!response.ok) throw new Error("Could not load featured products.");

        const data = await response.json();

        const mapped: Product[] = (data.products ?? []).map(
          (item: ApiProduct) => {
            const cover =
              item.images?.find((image) => image.isCover) ??
              [...(item.images ?? [])].sort(
                (a, b) => a.position - b.position
              )[0];

            return {
              id: item.id,
              name: item.name,
              category:
                item.category?.name ??
                item.discipline?.name ??
                "Collection",
              price: Number(item.price),
              image: cover?.url ?? "",
              description: item.description,
              featured: item.featured,
            };
          }
        );

        if (active) setFeaturedProducts(mapped);
      } catch {
        if (active) setFeaturedProducts([]);
      }
    }

    loadFeatured();

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <main>
        <section className="hero">
          <div className="hero-content">
            <p className="eyebrow">A WORLD OF DESIGN, IN ONE PLACE</p>
            <h1>Spaces that<br />tell a story.</h1>
            <p className="hero-description">
              Discover art, interiors, architectural ideas and
              thoughtfully selected objects for living.
            </p>
            <Link to="/shop" className="primary-button">
              Explore the collection <ArrowRight size={17} />
            </Link>
            <span className="hero-note">BASED IN KENYA · OPEN TO THE WORLD</span>
          </div>
          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1600"
              alt="Warm contemporary interior with natural materials"
            />
            <div className="image-caption">
              <span>01 / 04</span>
              <span>Spaces for living</span>
            </div>
          </div>
        </section>

        <section className="intro-section" id="about">
          <p className="eyebrow">THE ONEFORALL POINT OF VIEW</p>
          <h2>
            More than objects.<br />
            <span>A way of seeing.</span>
          </h2>
          <p>
            We bring together art, architecture, interiors and
            materials to make discovering thoughtful design easier.
          </p>
        </section>

        <section className="section" id="collections">
          <div className="section-heading">
            <div>
              <p className="eyebrow">EXPLORE OUR WORLD</p>
              <h2>Discover by discipline</h2>
            </div>
            <Link to="/shop" className="text-link">
              View everything <ArrowUpRight size={17} />
            </Link>
          </div>

          <div className="category-grid">
            {categories.map((category, index) => (
              <Link
                to={category.link}
                className="category-card"
                key={category.name}
              >
                <div className="category-image">
                  <img src={category.image} alt={category.name} />
                  <span className="category-number">0{index + 1}</span>
                  <span className="category-arrow"><ArrowUpRight /></span>
                </div>
                <h3>{category.name}</h3>
                <p>{category.description}</p>
              </Link>
            ))}
          </div>
        </section>

        {featuredProducts.length > 0 && (
          <section className="featured-section" id="shop">
            <div className="section-heading">
              <div>
                <p className="eyebrow">OBJECTS WITH INTENTION</p>
                <h2>Selected for you</h2>
              </div>
              <Link to="/shop" className="text-link">
                Explore the shop <ArrowUpRight size={17} />
              </Link>
            </div>

            <div className="product-grid">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        )}

        <section className="consultation-section" id="services">
          <div className="consultation-image">
            <img
              src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1200"
              alt="Beautifully designed contemporary living space"
            />
          </div>
          <div className="consultation-content">
            <p className="eyebrow">DESIGN SERVICES</p>
            <h2>Have a space<br />in mind?</h2>
            <p>
              From early ideas to considered design decisions,
              let's help bring your vision into focus.
            </p>
            <Link to="/services" className="primary-button">
              Explore services <ArrowRight size={17} />
            </Link>
          </div>
        </section>

        <section className="newsletter-section">
          <p className="eyebrow">A LITTLE INSPIRATION, DELIVERED</p>
          <h2>Stay in the picture.</h2>
          <p>Discover new collections, ideas and stories from ONEFORALL.</p>
          <form onSubmit={(event) => event.preventDefault()}>
            <input type="email" placeholder="Your email address" required />
            <button type="submit" aria-label="Subscribe">
              <ArrowRight />
            </button>
          </form>
        </section>
      </main>

      <footer className="footer">
        <Link to="/" className="logo footer-logo">
          ONEFORALL<span>.</span>
          <small>ART · DESIGN · LIVING</small>
        </Link>
        <p>Thoughtful design. One place.</p>
        <span>© 2026 ONEFORALL. All rights reserved.</span>
      </footer>
    </>
  );
}

export default Home;
