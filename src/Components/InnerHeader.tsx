
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useState } from "react";
import { Menu, X } from "lucide-react";

export default function InnerHeader() {
  const { cartCount } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <Link to="/" className="logo">
        ONEFORALL
        <small>ARCHITECTURE · INTERIORS · OBJECTS</small>
      </Link>

      <button
        className="mobile-menu"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <nav className={menuOpen ? "nav-links open" : "nav-links"}>
        <Link to="/shop" onClick={() => setMenuOpen(false)}>
          Shop
        </Link>

        <Link to="/signin" onClick={() => setMenuOpen(false)}>
          Sign in
        </Link>

        <Link to="/cart" onClick={() => setMenuOpen(false)}>
          Cart ({cartCount})
        </Link>
      </nav>
    </header>
  );
}
