
import { useEffect, useState } from "react";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/bookings`;

type Booking = {
  id: string;
  status: string;
  createdAt: string;
  scheduledAt?: string;
  user: {
    name: string;
    email: string;
  };
};

const statuses = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"];

export default function AdminBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  async function loadBookings() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load bookings.");
      }

      setBookings(data.bookings ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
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
        throw new Error(data.message || "Unable to update booking.");
      }

      setBookings((current) =>
        current.map((booking) =>
          booking.id === id ? { ...booking, status } : booking
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update booking."
      );
    } finally {
      setUpdating("");
    }
  }

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ONEFORALL · STUDIO</p>
          <h1>Bookings</h1>
          <p>Manage studio consultations and appointments.</p>
        </div>

        <button className="admin-button" onClick={loadBookings}>
          Refresh
        </button>
      </div>

      {error && <p className="admin-error">{error}</p>}

      {loading ? (
        <p>Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="admin-panel">
          <p>No consultation bookings yet.</p>
        </div>
      ) : (
        <div className="admin-panel admin-orders-list">
          {bookings.map((booking) => (
            <article className="admin-order-card" key={booking.id}>
              <div className="admin-order-top">
                <div>
                  <p className="admin-eyebrow">
                    BOOKING #{booking.id.slice(-8)}
                  </p>
                  <h3>{booking.user.name}</h3>
                  <p>{booking.user.email}</p>
                  <p>
                    Requested:{" "}
                    {new Date(booking.createdAt).toLocaleDateString()}
                  </p>
                  <p>
                    Appointment:{" "}
                    {booking.scheduledAt
                      ? new Date(booking.scheduledAt).toLocaleString()
                      : "Not scheduled"}
                  </p>
                </div>

                <strong>{booking.status}</strong>
              </div>

              <div className="admin-order-actions">
                <label>
                  Booking status
                  <select
                    value={booking.status}
                    disabled={updating === booking.id}
                    onChange={(event) =>
                      updateStatus(booking.id, event.target.value)
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                {updating === booking.id && <span>Saving...</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
