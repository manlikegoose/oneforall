import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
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
    name: "Architecture",
    description: "Spaces, structures and ideas shaped by thoughtful design.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900",
    link: "/shop?discipline=architecture",
  },
  {
    name: "Food",
    description: "Discover good food, thoughtful finds and everyday inspiration.",
    image:
      "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=900",
    link: "/shop?discipline=food",
  },
  {
    name: "Clothing",
    description: "Considered pieces for personal style and everyday living.",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900",
    link: "/shop?discipline=clothing",
  },
];

function Home() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);

  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [newsletterMessage, setNewsletterMessage] = useState("");
  const [newsletterError, setNewsletterError] = useState(false);
  const [newsletterLoading, setNewsletterLoading] = useState(false);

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
                (a, b) => a.position - b.position,
              )[0];

            return {
              id: item.id,
              name: item.name,
              category:
                item.category?.name ?? item.discipline?.name ?? "Collection",
              price: Number(item.price),
              image: cover?.url ?? "",
              description: item.description,
              featured: item.featured,
            };
          },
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

  async function handleNewsletterSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setNewsletterMessage("");
    setNewsletterError(false);

    if (!newsletterConsent) {
      setNewsletterError(true);
      setNewsletterMessage("Please agree to receive newsletter updates.");
      return;
    }

    try {
      setNewsletterLoading(true);

      const response = await fetch(
        `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/newsletter/subscribe`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: newsletterEmail,
            consent: newsletterConsent,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Subscription failed.");
      }

      setNewsletterMessage(data.message);
      setNewsletterEmail("");
      setNewsletterConsent(false);
    } catch (error) {
      setNewsletterError(true);

      setNewsletterMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setNewsletterLoading(false);
    }
  }

  return (
    <>
      <main>
        {/* HERO */}
        <section className="hero">
          <div className="hero-content">
            <p className="eyebrow">A WORLD OF DESIGN, IN ONE PLACE</p>

            <h1>
              Thoughtful
              <br />
              living, together.
            </h1>

            <p className="hero-description">
              Explore architecture, food and clothing through one considered
              collection of products, ideas and inspiration.
            </p>

            <Link to="/shop" className="primary-button">
              Explore the collection <ArrowRight size={17} />
            </Link>

            <span className="hero-note">
              BASED IN KENYA · OPEN TO THE WORLD
            </span>
          </div>

          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1600"
              alt="Warm contemporary space with natural materials"
            />

            <div className="image-caption">
              <span>01 / 03</span>
              <span>Thoughtful living</span>
            </div>
          </div>
        </section>

        {/* INTRO */}
        <section className="intro-section" id="about">
          <p className="eyebrow">THE ONEFORALL POINT OF VIEW</p>

          <h2>
            Different interests.
            <br />
            <span>One point of view.</span>
          </h2>

          <p>
            ONEFORALL brings architecture, food and clothing together in one
            place, making it easier to discover considered products and ideas
            for everyday life.
          </p>
        </section>

        {/* DEPARTMENTS */}
        <section className="section" id="collections">
          <div className="section-heading">
            <div>
              <p className="eyebrow">EXPLORE OUR WORLD</p>
              <h2>Discover our departments</h2>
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

                  <span className="category-number">
                    0{index + 1}
                  </span>

                  <span className="category-arrow">
                    <ArrowUpRight size={20} />
                  </span>
                </div>

                <h3>{category.name}</h3>
                <p>{category.description}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* FEATURED PRODUCTS */}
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

        {/* SERVICES */}
        <section className="consultation-section" id="services">
          <div className="consultation-image">
            <img
              src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1200"
              alt="Thoughtfully designed contemporary living space"
            />
          </div>

          <div className="consultation-content">
            <p className="eyebrow">BEYOND THE STORE</p>

            <h2>
              Bring your
              <br />
              ideas to life.
            </h2>

            <p>
              Looking for professional support with a project? Explore our
              services and find out how we can help bring your ideas into focus.
            </p>

            <Link to="/services" className="primary-button">
              Explore services <ArrowRight size={17} />
            </Link>
          </div>
        </section>

        {/* NEWSLETTER */}
        <section className="newsletter-section">
          <p className="eyebrow">A LITTLE INSPIRATION, DELIVERED</p>

          <h2>Stay in the picture.</h2>

          <p>
            Discover new collections, ideas and stories from ONEFORALL.
          </p>

          <form onSubmit={handleNewsletterSubmit}>
            <div className="newsletter-input-row">
              <input
                type="email"
                placeholder="Your email address"
                value={newsletterEmail}
                onChange={(event) => setNewsletterEmail(event.target.value)}
                required
                disabled={newsletterLoading}
                aria-label="Email address"
              />

              <button
                type="submit"
                aria-label="Subscribe"
                disabled={newsletterLoading}
              >
                {newsletterLoading ? "..." : <ArrowRight size={20} />}
              </button>
            </div>

            <label className="newsletter-consent">
              <input
                type="checkbox"
                checked={newsletterConsent}
                onChange={(event) =>
                  setNewsletterConsent(event.target.checked)
                }
                disabled={newsletterLoading}
              />

              <span>
                I agree to receive newsletter updates from ONEFORALL.
              </span>
            </label>
          </form>

          {newsletterMessage && (
            <p
              className={`newsletter-message ${
                newsletterError ? "error" : "success"
              }`}
              role="status"
            >
              {newsletterMessage}
            </p>
          )}
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <Link to="/" className="logo footer-logo">
          ONEFORALL<span>.</span>
          <small>ARCHITECTURE · FOOD · CLOTHING</small>
        </Link>

        <p>Thoughtful design. One place.</p>

        <span>© 2026 ONEFORALL. All rights reserved.</span>
      </footer>
    </>
  );
}

export default Home;