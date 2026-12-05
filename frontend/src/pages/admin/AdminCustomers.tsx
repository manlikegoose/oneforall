
import { useEffect, useState } from "react";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/customers`;

type Customer = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  _count: {
    orders: number;
    bookings: number;
  };
};

export default function AdminCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadCustomers(query = "") {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      if (query.trim()) {
        params.set("search", query.trim());
      }

      const response = await fetch(
        `${API}?${params.toString()}`,
        { credentials: "include" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load customers.");
      }

      setCustomers(data.customers ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    loadCustomers(search);
  }

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ONEFORALL · CLIENTS</p>
          <h1>Customers</h1>
          <p>Manage your studio's customer directory.</p>
        </div>

        <button
          className="admin-button"
          onClick={() => loadCustomers(search)}
        >
          Refresh
        </button>
      </div>

      <form className="admin-customer-search" onSubmit={handleSearch}>
        <input
          type="search"
          placeholder="Search by customer name or email..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <button className="admin-button" type="submit">
          Search
        </button>
      </form>

      {error && <p className="admin-error">{error}</p>}

      {loading ? (
        <p>Loading customers...</p>
      ) : customers.length === 0 ? (
        <div className="admin-panel">
          <p>No customers found.</p>
        </div>
      ) : (
        <div className="admin-panel">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Orders</th>
                  <th>Bookings</th>
                  <th>Joined</th>
                </tr>
              </thead>

              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <strong>{customer.name}</strong>
                      <br />
                      <span>{customer.email}</span>
                    </td>
                    <td>{customer._count.orders}</td>
                    <td>{customer._count.bookings}</td>
                    <td>
                      {new Date(customer.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="admin-customer-total">
        {customers.length} customer(s) displayed
      </p>
    </section>
  );
}
