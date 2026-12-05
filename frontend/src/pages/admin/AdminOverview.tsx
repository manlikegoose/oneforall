
import { useEffect, useState } from "react";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}`;

type OverviewData = {
  products: {
    total: number;
    published: number;
    drafts: number;
    archived: number;
  };
  customers: number;
  orders: number;
  bookings: number;
};

export default function AdminOverview() {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOverview() {
      try {
        const response = await fetch(`${API_URL}/api/admin/overview`, {
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Could not load the admin overview.");
        }

        const data = await response.json();
        setOverview(data.overview);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    loadOverview();
  }, []);

  if (loading) return <p>Loading overview...</p>;
  if (error) return <p>{error}</p>;
  if (!overview) return <p>No overview data available.</p>;

  return (
    <div>
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">CHAPTER 01 — OVERVIEW</p>
          <h1>Welcome to the atelier.</h1>
          <p>Your ONEFORALL business at a glance.</p>
        </div>
      </div>

      <div className="admin-stat-grid">
        <article className="admin-stat-card">
          <span>Total products</span>
          <strong>{overview.products.total}</strong>
          <small>{overview.products.published} published</small>
        </article>

        <article className="admin-stat-card">
          <span>Draft products</span>
          <strong>{overview.products.drafts}</strong>
          <small>Awaiting publication</small>
        </article>

        <article className="admin-stat-card">
          <span>Customers</span>
          <strong>{overview.customers}</strong>
          <small>Registered accounts</small>
        </article>

        <article className="admin-stat-card">
          <span>Orders</span>
          <strong>{overview.orders}</strong>
          <small>Total orders</small>
        </article>

        <article className="admin-stat-card">
          <span>Bookings</span>
          <strong>{overview.bookings}</strong>
          <small>Consultation bookings</small>
        </article>

        <article className="admin-stat-card">
          <span>Archived products</span>
          <strong>{overview.products.archived}</strong>
          <small>Not currently published</small>
        </article>
      </div>
    </div>
  );
}
