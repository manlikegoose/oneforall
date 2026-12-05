
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import "./admin.css";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}`;

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export default function AdminLayout() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    async function verifyAdmin() {
      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          credentials: "include",
        });

        if (!response.ok) {
          setError(
            response.status === 401
              ? "Please sign in to access the admin area."
              : "Unable to verify your administrator access."
          );
          return;
        }

        const data = await response.json();
        const currentUser = data.user ?? data;

        if (currentUser.role !== "ADMIN") {
          setError("Administrator access is required.");
          return;
        }

        setUser(currentUser);
      } catch {
        setError("Cannot connect to the ONEFORALL server.");
      } finally {
        setLoading(false);
      }
    }

    verifyAdmin();
  }, []);

  async function handleLogout() {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      navigate("/signin");
    }
  }

  if (loading) {
    return <main className="admin-message">Verifying administrator access...</main>;
  }

  if (!user) {
    return (
      <main className="admin-message">
        <h1>Admin access unavailable</h1>
        <p>{error}</p>
        <Link to="/signin">Return to sign in</Link>
      </main>
    );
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
          <NavLink to="/admin/products">Products</NavLink>
          <NavLink to="/admin/orders">Orders</NavLink>
          <NavLink to="/admin/bookings">Bookings</NavLink>
          <NavLink to="/admin/customers">Customers</NavLink>
          <NavLink to="/admin/settings">Settings</NavLink>
        </nav>

        <div className="admin-sidebar-bottom">
          <p>{user.name}</p>
          <span>{user.email}</span>
          <button onClick={handleLogout}>Sign out</button>
          <Link to="/">Visit storefront</Link>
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
