
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, CalendarDays, ArrowRight } from "lucide-react";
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
    images: {
      url: string;
      altText: string | null;
    }[];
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
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAccount() {
      try {
        const [ordersResponse, bookingsResponse] = await Promise.all([
          fetch(`${API}/account/orders`, {
            credentials: "include",
          }),
          fetch(`${API}/account/bookings`, {
            credentials: "include",
          }),
        ]);

        if (!ordersResponse.ok || !bookingsResponse.ok) {
          throw new Error("Unable to load your account information.");
        }

        const ordersData = await ordersResponse.json();
        const bookingsData = await bookingsResponse.json();

        if (active) {
          setOrders(ordersData.orders ?? []);
          setBookings(bookingsData.bookings ?? []);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong.",
          );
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
        <h1>Your orders.</h1>
        <p>A record of your collection and studio bookings.</p>
      </header>

      {error && <p role="alert">{error}</p>}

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
                      {new Date(order.createdAt).toLocaleDateString(
                        "en-KE",
                        {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        },
                      )}
                    </span>
                  </div>

                  <div className="account-order-status">
                    <span>{statusLabel(order.status)}</span>
                    <small>
                      Payment:{" "}
                      {statusLabel(
                        order.payments[0]?.status ?? "PENDING",
                      )}
                    </small>
                  </div>
                </div>

                <div className="account-order-items">
                  {order.items.map((item) => (
                    <div className="account-order-item" key={item.id}>
                      <img
                        src={
                          item.product.images[0]?.url ||
                          "/placeholder-product.png"
                        }
                        alt={
                          item.product.images[0]?.altText ||
                          item.product.name
                        }
                      />
                      <div>
                        <strong>{item.product.name}</strong>
                        <span>Quantity: {item.quantity}</span>
                        <span>
                          {money(
                            Number(item.unitPrice) * item.quantity,
                          )}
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
    </main>
  );
}
