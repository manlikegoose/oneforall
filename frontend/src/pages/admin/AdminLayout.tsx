
import { Link, NavLink, Outlet, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./admin.css";

export default function AdminLayout() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await signOut();
    } finally {
      navigate("/signin", { replace: true });
    }
  }

  if (loading) {
    return (
      <main className="admin-message">
        Verifying administrator access...
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/signin" replace />;
  }

  if (user.role !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand">
          ONEFORALL
          <span>ADMINISTRATION</span>
        </Link>

        <nav className="admin-navigation">
          <NavLink to="/admin" end>
            Overview
          </NavLink>

          <NavLink to="/admin/products">
            Products
          </NavLink>

          <NavLink to="/admin/orders">
            Orders
          </NavLink>

          <NavLink to="/admin/bookings">
            Bookings
          </NavLink>

          <NavLink to="/admin/customers">
            Customers
          </NavLink>

          <NavLink to="/admin/settings">
            Settings
          </NavLink>
        </nav>

        <div className="admin-sidebar-bottom">
          <p>{user.name}</p>
          <span>{user.email}</span>

          <button type="button" onClick={handleLogout}>
            Sign out
          </button>

          <Link to="/">
            Visit storefront
          </Link>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <span>ONEFORALL / ADMIN</span>
          <span>Administrator</span>
        </header>

        <section className="admin-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
