
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  CalendarDays,
  ArrowRight,
  UserRound,
  Save,
  Loader2,
} from "lucide-react";
import { formatPrice } from "../data/products";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;

type OrderItem = {
  id: string;
  quantity: number;
  unitPrice: string | number;
  product: {
    id: string;
    name: string;
    slug: string;
    images: { url: string; altText: string | null }[];
  };
};

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: string | number;
  deliveryFee: string | number;
  total: string | number;
  createdAt: string;
  items: OrderItem[];
  payments: {
    status: string;
    provider: string;
    createdAt: string;
  }[];
};

type Booking = {
  id: string;
  status: string;
  startsAt: string;
  endsAt: string;
  notes: string | null;
  createdAt: string;
};

type Profile = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
};

function money(value: string | number) {
  return formatPrice(Number(value));
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ").toLowerCase();
}

function formatAppointment(value: string) {
  return new Date(value).toLocaleString("en-KE", {
    timeZone: "Africa/Nairobi",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function Account() {
  const [activeTab, setActiveTab] = useState<"orders" | "details">("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      try {
        const [ordersResponse, bookingsResponse, profileResponse] =
          await Promise.all([
            fetch(`${API}/account/orders`, { credentials: "include" }),
            fetch(`${API}/account/bookings`, { credentials: "include" }),
            fetch(`${API}/account/profile`, { credentials: "include" }),
          ]);

        if (!ordersResponse.ok || !bookingsResponse.ok || !profileResponse.ok) {
          throw new Error("Unable to load your account information.");
        }

        const [ordersData, bookingsData, profileData] = await Promise.all([
          ordersResponse.json(),
          bookingsResponse.json(),
          profileResponse.json(),
        ]);

        if (active) {
          setOrders(ordersData.orders ?? []);
          setBookings(bookingsData.bookings ?? []);
          setProfile(profileData.user);
          setName(profileData.user.name ?? "");
          setPhone(profileData.user.phone ?? "");
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Something went wrong.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAccount();

    return () => {
      active = false;
    };
  }, []);

  async function saveDetails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const response = await fetch(`${API}/account/profile`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update your details.");
      }

      setProfile(data.user);
      setName(data.user.name);
      setPhone(data.user.phone ?? "");
      setSuccess("Your details have been updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="account-page">
        <p>Loading your account...</p>
      </main>
    );
  }

  return (
    <main className="account-page">
      <header className="account-heading">
        <span className="eyebrow">ONEFORALL · YOUR ACCOUNT</span>
        <h1>Your account.</h1>
        <p>Manage your orders and personal details.</p>
      </header>

      <nav
        aria-label="Account sections"
        style={{
          display: "flex",
          gap: 12,
          borderBottom: "1px solid #e5e5e5",
          marginBottom: 32,
        }}
      >
        <button
          type="button"
          onClick={() => {
            setActiveTab("orders");
            setError("");
            setSuccess("");
          }}
          aria-pressed={activeTab === "orders"}
          style={{
            padding: "14px 18px",
            border: "none",
            borderBottom: activeTab === "orders" ? "2px solid #008C45" : "2px solid transparent",
            background: "transparent",
            color: activeTab === "orders" ? "#008C45" : "inherit",
            fontWeight: activeTab === "orders" ? 600 : 400,
            cursor: "pointer",
          }}
        >
          <Package size={17} style={{ verticalAlign: "middle", marginRight: 8 }} />
          My Orders
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("details");
            setError("");
            setSuccess("");
          }}
          aria-pressed={activeTab === "details"}
          style={{
            padding: "14px 18px",
            border: "none",
            borderBottom: activeTab === "details" ? "2px solid #008C45" : "2px solid transparent",
            background: "transparent",
            color: activeTab === "details" ? "#008C45" : "inherit",
            fontWeight: activeTab === "details" ? 600 : 400,
            cursor: "pointer",
          }}
        >
          <UserRound size={17} style={{ verticalAlign: "middle", marginRight: 8 }} />
          My Details
        </button>
      </nav>

      {error && <p role="alert">{error}</p>}

      {activeTab === "details" && (
        <section className="account-section">
          <div className="account-section-heading">
            <div>
              <span className="eyebrow">YOUR PROFILE</span>
              <h2>Personal details</h2>
            </div>
            <UserRound size={23} />
          </div>

          <form
            onSubmit={saveDetails}
            style={{ maxWidth: 560, display: "grid", gap: 20 }}
          >
            <label style={{ display: "grid", gap: 8 }}>
              <span className="eyebrow">FULL NAME</span>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
                style={{ width: "100%", padding: 13, boxSizing: "border-box" }}
              />
            </label>

            <label style={{ display: "grid", gap: 8 }}>
              <span className="eyebrow">EMAIL ADDRESS</span>
              <input
                type="email"
                value={profile?.email ?? ""}
                readOnly
                disabled
                style={{
                  width: "100%",
                  padding: 13,
                  boxSizing: "border-box",
                  background: "#f5f5f5",
                  cursor: "not-allowed",
                }}
              />
              <small>Your email address is linked to your login account.</small>
            </label>

            <label style={{ display: "grid", gap: 8 }}>
              <span className="eyebrow">PHONE NUMBER</span>
              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                maxLength={30}
                autoComplete="tel"
                placeholder="e.g. 0712 345 678"
                style={{ width: "100%", padding: 13, boxSizing: "border-box" }}
              />
            </label>

            {success && (
              <p role="status" style={{ color: "#008C45" }}>
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 9,
                padding: "14px 22px",
                background: "#008C45",
                color: "#fff",
                border: "none",
                cursor: saving ? "wait" : "pointer",
                opacity: saving ? 0.7 : 1,
                width: "fit-content",
              }}
            >
              {saving ? <Loader2 size={17} /> : <Save size={17} />}
              {saving ? "Saving..." : "Save details"}
            </button>
          </form>

          {profile?.createdAt && (
            <p style={{ marginTop: 32, color: "#777", fontSize: 13 }}>
              Member since{" "}
              {new Date(profile.createdAt).toLocaleDateString("en-KE", {
                month: "long",
                year: "numeric",
              })}
            </p>
          )}
        </section>
      )}

      {activeTab === "orders" && (
        <>
          <section className="account-section">
            <div className="account-section-heading">
              <div>
                <span className="eyebrow">YOUR COLLECTION</span>
                <h2>Order history</h2>
              </div>
              <Package size={23} />
            </div>

            {orders.length === 0 ? (
              <div className="account-empty">
                <Package size={30} />
                <h3>No orders yet.</h3>
                <p>Your orders will appear here after checkout.</p>
                <Link to="/shop">
                  Explore the collection <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <div className="account-orders">
                {orders.map((order) => (
                  <article className="account-order" key={order.id}>
                    <div className="account-order-top">
                      <div>
                        <span className="eyebrow">ORDER REFERENCE</span>
                        <h3>{order.orderNumber}</h3>
                        <span>
                          {new Date(order.createdAt).toLocaleDateString("en-KE", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      <div className="account-order-status">
                        <span>{statusLabel(order.status)}</span>
                        <small>
                          Payment:{" "}
                          {statusLabel(order.payments[0]?.status ?? "PENDING")}
                        </small>
                        {order.payments[0]?.provider && (
                          <small>{order.payments[0].provider}</small>
                        )}
                      </div>
                    </div>

                    <div className="account-order-items">
                      {order.items.map((item) => (
                        <div className="account-order-item" key={item.id}>
                          <img
                            src={item.product.images[0]?.url || "/placeholder-product.png"}
                            alt={item.product.images[0]?.altText || item.product.name}
                          />
                          <div>
                            <strong>{item.product.name}</strong>
                            <span>Quantity: {item.quantity}</span>
                            <span>
                              {money(Number(item.unitPrice) * item.quantity)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="account-order-bottom">
                      <span>Order total</span>
                      <strong>{money(order.total)}</strong>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="account-section">
            <div className="account-section-heading">
              <div>
                <span className="eyebrow">THE ATELIER</span>
                <h2>Studio bookings</h2>
              </div>
              <CalendarDays size={23} />
            </div>

            {bookings.length === 0 ? (
              <div className="account-empty">
                <CalendarDays size={28} />
                <h3>No bookings yet.</h3>
                <p>Your studio consultations will appear here.</p>
                <Link to="/services">
                  Explore studio services <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <div className="account-bookings">
                {bookings.map((booking) => (
                  <article className="account-booking" key={booking.id}>
                    <strong>
                      Booking {booking.id.slice(-8).toUpperCase()}
                    </strong>
                    <span>{statusLabel(booking.status)}</span>
                    <p>
                      <strong>Appointment:</strong>{" "}
                      {formatAppointment(booking.startsAt)}
                    </p>
                    <p>
                      <strong>Ends:</strong>{" "}
                      {new Date(booking.endsAt).toLocaleTimeString("en-KE", {
                        timeZone: "Africa/Nairobi",
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                      })}
                    </p>
                    <small>
                      Requested{" "}
                      {new Date(booking.createdAt).toLocaleDateString("en-KE")}
                    </small>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
