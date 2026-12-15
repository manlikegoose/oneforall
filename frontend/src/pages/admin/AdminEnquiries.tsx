
import { useEffect, useState } from "react";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/enquiries`;

type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  projectType: string | null;
  location: string | null;
  message: string;
  status: string;
  createdAt: string;
};

const statuses = ["NEW", "REVIEWING", "RESPONDED", "CLOSED"];

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-KE", {
    timeZone: "Africa/Nairobi",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  async function loadEnquiries() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load enquiries.");
      }

      setEnquiries(data.enquiries ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEnquiries();
  }, []);

  async function updateStatus(id: string, status: string) {
    setUpdating(id);
    setError("");

    try {
      const response = await fetch(`${API}/${id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update enquiry.");
      }

      setEnquiries((current) =>
        current.map((enquiry) =>
          enquiry.id === id ? { ...enquiry, status } : enquiry
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update enquiry."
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
          <h1>Enquiries</h1>
          <p>Review and manage customer service enquiries.</p>
        </div>

        <button className="admin-button" onClick={loadEnquiries}>
          Refresh
        </button>
      </div>

      {error && <p className="admin-error">{error}</p>}

      {loading ? (
        <p>Loading enquiries...</p>
      ) : enquiries.length === 0 ? (
        <div className="admin-panel">
          <p>No service enquiries yet.</p>
        </div>
      ) : (
        <div className="admin-panel admin-orders-list">
          {enquiries.map((enquiry) => (
            <article className="admin-order-card" key={enquiry.id}>
              <div className="admin-order-top">
                <div>
                  <p className="admin-eyebrow">
                    ENQUIRY #{enquiry.id.slice(-8)}
                  </p>

                  <h3>{enquiry.name}</h3>
                  <p>{enquiry.email}</p>

                  {enquiry.phone && <p>Phone: {enquiry.phone}</p>}

                  <p>
                    Service: {enquiry.projectType || "Not specified"}
                  </p>

                  {enquiry.location && (
                    <p>Location: {enquiry.location}</p>
                  )}

                  <p>Received: {formatDate(enquiry.createdAt)}</p>

                  <details>
                    <summary>View project brief</summary>
                    <p style={{ whiteSpace: "pre-wrap" }}>
                      {enquiry.message}
                    </p>
                  </details>
                </div>

                <strong>{enquiry.status}</strong>
              </div>

              <div className="admin-order-actions">
                <label>
                  Enquiry status
                  <select
                    value={enquiry.status}
                    disabled={updating === enquiry.id}
                    onChange={(event) =>
                      updateStatus(enquiry.id, event.target.value)
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                {updating === enquiry.id && <span>Saving...</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
