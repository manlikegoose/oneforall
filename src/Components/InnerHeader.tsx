
import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function InnerHeader() {
  const { cartCount } = useCart();

  return (
    <header className="site-header">
      <Link to="/" className="logo">
        ONEFORALL<span>.</span>
        <small>ART · DESIGN · LIVING</small>
      </Link>

      <nav className="nav-links inner-nav">
        <Link to="/">Home</Link>
        <Link to="/shop">Collections</Link>
        <Link to="/#services">Services</Link>
      </nav>

      <Link to="/cart" className="cart-nav-link">
        <ShoppingBag size={19} />
        <span>Bag ({cartCount})</span>
      </Link>
    </header>
  );
}
