import React from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { useState } from "react";

const categories = [
  {
    name: "Art",
    description: "Artwork and creative expression",
    image:
      "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=900",
  },
  {
    name: "Interiors",
    description: "Furniture and considered spaces",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900",
  },
  {
    name: "Architecture",
    description: "Ideas, structures and spaces",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900",
  },
  {
    name: "Materials & Finishes",
    description: "The details that make a space",
    image:
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=900",
  },
];

const products = [
  {
    name: "Sculptural Ceramic Vessel",
    category: "Objects",
    price: "KES 8,500",
    image:
      "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=800",
  },
  {
    name: "Contemporary Lounge Chair",
    category: "Furniture",
    price: "KES 68,000",
    image:
      "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800",
  },
  {
    name: "Abstract Canvas Study",
    category: "Art",
    price: "KES 24,000",
    image:
      "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=800",
  },
];

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <a href="#" className="logo">
        ONEFORALL<span>.</span>
        <small>ART · DESIGN · LIVING</small>
      </a>

      <nav className={menuOpen ? "nav-links open" : "nav-links"}>
        <a href="#collections" onClick={() => setMenuOpen(false)}>Collections</a>
        <a href="#shop" onClick={() => setMenuOpen(false)}>Shop</a>
        <a href="#services" onClick={() => setMenuOpen(false)}>Services</a>
        <a href="#about" onClick={() => setMenuOpen(false)}>Our story</a>
      </nav>

      <div className="header-actions">
        <button aria-label="Search"><Search size={19} /></button>
        <button aria-label="Account"><UserRound size={19} /></button>
        <button aria-label="Shopping bag"><ShoppingBag size={19} /></button>
        <button
          className="mobile-menu"
          aria-label="Toggle menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

function Home() {
  return (
    <>
      <Header />

      <main>
        <section className="hero">
          <div className="hero-content">
            <p className="eyebrow">A WORLD OF DESIGN, IN ONE PLACE</p>
            <h1>Spaces that<br />tell a story.</h1>
            <p className="hero-description">
              Discover art, interiors, architectural ideas and
              thoughtfully selected objects for living.
            </p>
            <a href="#collections" className="primary-button">
              Explore the collection <ArrowRight size={17} />
            </a>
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
            <a href="#shop" className="text-link">
              View everything <ArrowUpRight size={17} />
            </a>
          </div>

          <div className="category-grid">
            {categories.map((category, index) => (
              <a href="#shop" className="category-card" key={category.name}>
                <div className="category-image">
                  <img src={category.image} alt={category.name} />
                  <span className="category-number">0{index + 1}</span>
                  <span className="category-arrow"><ArrowUpRight /></span>
                </div>
                <h3>{category.name}</h3>
                <p>{category.description}</p>
              </a>
            ))}
          </div>
        </section>

        <section className="featured-section" id="shop">
          <div className="section-heading">
            <div>
              <p className="eyebrow">OBJECTS WITH INTENTION</p>
              <h2>Selected for you</h2>
            </div>
            <a href="#shop" className="text-link">
              Explore the shop <ArrowUpRight size={17} />
            </a>
          </div>

          <div className="product-grid">
            {products.map((product) => (
              <article className="product-card" key={product.name}>
                <div className="product-image">
                  <img src={product.image} alt={product.name} />
                  <button className="quick-view">Discover <ArrowUpRight size={15} /></button>
                </div>
                <p className="product-category">{product.category}</p>
                <h3>{product.name}</h3>
                <p className="product-price">{product.price}</p>
              </article>
            ))}
          </div>
        </section>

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
            <a href="mailto:hello@oneforall.co.ke" className="primary-button">
              Explore consultations <ArrowRight size={17} />
            </a>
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
        <a href="#" className="logo footer-logo">
          ONEFORALL<span>.</span>
          <small>ART · DESIGN · LIVING</small>
        </a>
        <p>Thoughtful design. One place.</p>
        <span>© 2026 ONEFORALL. All rights reserved.</span>
      </footer>
    </>
  );
}

export default Home;
