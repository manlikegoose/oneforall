
import { useEffect, useState } from "react";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/orders`;

type Order = {
  id: string;
  status: string;
  total: number | string;
  createdAt: string;
  user: {
    name: string;
    email: string;
  };
  items: {
    id: string;
    quantity: number;
    name?: string;
  }[];
  payments: {
    id: string;
    status: string;
    amount: number | string;
    method: string;
  }[];
};

const statuses = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  async function loadOrders() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders.");
      }

      setOrders(data.orders ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function updateStatus(id: string, status: string) {
    setUpdating(id);
    setError("");

    try {
      const response = await fetch(`${API}/${id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order.");
      }

      setOrders((current) =>
        current.map((order) =>
          order.id === id ? { ...order, status } : order
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update order."
      );
    } finally {
      setUpdating("");
    }
  }

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ONEFORALL · COMMERCE</p>
          <h1>Orders</h1>
          <p>Manage customer orders and fulfilment.</p>
        </div>

        <button className="admin-button" onClick={loadOrders}>
          Refresh
        </button>
      </div>

      {error && <p className="admin-error">{error}</p>}

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="admin-panel">
          <p>No orders have been placed yet.</p>
        </div>
      ) : (
        <div className="admin-panel admin-orders-list">
          {orders.map((order) => (
            <article className="admin-order-card" key={order.id}>
              <div className="admin-order-top">
                <div>
                  <p className="admin-eyebrow">
                    ORDER #{order.id.slice(-8)}
                  </p>
                  <h3>{order.user.name}</h3>
                  <p>{order.user.email}</p>
                  <p>
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="admin-order-total">
                  <strong>
                    KSh {Number(order.total).toLocaleString()}
                  </strong>
                  <span>{order.items.length} item(s)</span>
                </div>
              </div>

              <div className="admin-order-items">
                {order.items.map((item) => (
                  <p key={item.id}>
                    {item.name || "Product"} · Quantity: {item.quantity}
                  </p>
                ))}
              </div>

              <div className="admin-order-payments">
                <strong>Payments</strong>
                {order.payments.length === 0 ? (
                  <p>No payment recorded.</p>
                ) : (
                  order.payments.map((payment) => (
                    <p key={payment.id}>
                      {payment.method} · {payment.status} · KSh{" "}
                      {Number(payment.amount).toLocaleString()}
                    </p>
                  ))
                )}
              </div>

              <div className="admin-order-actions">
                <label>
                  Order status
                  <select
                    value={order.status}
                    disabled={updating === order.id}
                    onChange={(event) =>
                      updateStatus(order.id, event.target.value)
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                {updating === order.id && <span>Saving...</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
