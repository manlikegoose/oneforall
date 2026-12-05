
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export default function InnerHeader() {
  const { cartCount } = useCart();
  const { user, loading, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    setMenuOpen(false);
    navigate("/", { replace: true });
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <Link to="/" className="logo" onClick={closeMenu}>
        ONEFORALL
        <small>ARCHITECTURE · INTERIORS · OBJECTS</small>
      </Link>

      <button
        className="mobile-menu"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle navigation"
        aria-expanded={menuOpen}
      >
        {menuOpen ? <X /> : <Menu />}
      </button>

      <nav className={menuOpen ? "nav-links open" : "nav-links"}>
        <Link to="/shop" onClick={closeMenu}>
          Shop
        </Link>

        {!loading && (
          <>
            {user ? (
              <>
                <Link to="/account" onClick={closeMenu}>
                  My account
                </Link>

                {user.role === "ADMIN" && (
                  <Link to="/admin" onClick={closeMenu}>
                    Admin
                  </Link>
                )}

                <button
                  type="button"
                  className="header-signout"
                  onClick={handleSignOut}
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/signin" onClick={closeMenu}>
                Sign in
              </Link>
            )}
          </>
        )}

        <Link to="/cart" onClick={closeMenu}>
          Cart ({cartCount})
        </Link>
      </nav>
    </header>
  );
}
