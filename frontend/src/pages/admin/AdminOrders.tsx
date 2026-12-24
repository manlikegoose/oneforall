import { useEffect, useState } from "react";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/admin/orders`;

type OrderItem = {
  id: string;
  quantity: number;
  product?: {
    name?: string;
  } | null;
  name?: string;
};

type Payment = {
  id: string;
  status: string;
  amount: number | string;
  provider?: string;
  method?: string;
  payerPhone?: string | null;
  providerReference?: string | null;
  checkoutRequestId?: string | null;
};

type Order = {
  id: string;
  orderNumber?: string;
  status: string;
  subtotal?: number | string;
  deliveryFee?: number | string;
  total: number | string;
  createdAt: string;
  user: {
    name: string;
    email: string;
  };
  recipientName?: string | null;
  recipientPhone?: string | null;
  deliveryCounty?: string | null;
  deliveryTown?: string | null;
  deliveryArea?: string | null;
  deliveryAddress?: string | null;
  deliveryApartment?: string | null;
  deliveryLandmark?: string | null;
  deliveryInstructions?: string | null;
  items: OrderItem[];
  payments: Payment[];
};

const statuses = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

function money(value: number | string | undefined) {
  return `KSh ${Number(value ?? 0).toLocaleString()}`;
}

async function readResponse(response: Response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed (${response.status}).`,
    );
  }

  return data;
}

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

      const data = await readResponse(response);

      setOrders(data.orders ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load orders.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  // Update order fulfilment status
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

      await readResponse(response);

      await loadOrders();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update order.",
      );
    } finally {
      setUpdating("");
    }
  }

  // Verify or reject a customer's Pochi payment
  async function verifyPochiPayment(
    orderId: string,
    paymentId: string,
    decision: "SUCCESSFUL" | "FAILED",
  ) {
    const actionKey = `payment-${paymentId}`;

    const confirmed = window.confirm(
      decision === "SUCCESSFUL"
        ? "Have you checked the owner's Pochi account and confirmed the transaction and exact amount?"
        : "Are you sure you want to mark this Pochi payment as unsuccessful?",
    );

    if (!confirmed) return;

    setUpdating(actionKey);
    setError("");

    try {
      const response = await fetch(
        `${API}/${encodeURIComponent(orderId)}/payments/${encodeURIComponent(paymentId)}/verify`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ decision }),
        },
      );

      await readResponse(response);

      await loadOrders();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to verify payment.",
      );
    } finally {
      setUpdating("");
    }
  }

  return (
    <section className="admin-content">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">
            ONEFORALL · COMMERCE
          </p>

          <h1>Orders</h1>

          <p>Manage customer orders and fulfilment.</p>
        </div>

        <button
          className="admin-button"
          onClick={loadOrders}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="admin-panel">
          <p>No orders have been placed yet.</p>
        </div>
      ) : (
        <div className="admin-panel admin-orders-list">
          {orders.map((order) => (
            <article
              className="admin-order-card"
              key={order.id}
            >
              <div className="admin-order-top">
                <div>
                  <p className="admin-eyebrow">
                    ORDER #
                    {order.orderNumber || order.id.slice(-8)}
                  </p>

                  <h3>{order.user?.name || "Customer"}</h3>

                  <p>
                    {order.user?.email || "No email available"}
                  </p>

                  <p>
                    {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="admin-order-total">
                  <strong>{money(order.total)}</strong>
                  <span>{order.items.length} item(s)</span>
                </div>
              </div>

              <div className="admin-order-items">
                <strong>Ordered items</strong>

                {order.items.map((item) => (
                  <p key={item.id}>
                    {item.product?.name || item.name || "Product"}{" "}
                    · Quantity: {item.quantity}
                  </p>
                ))}
              </div>

              <div className="admin-order-payments">
                <strong>Payments</strong>

                {order.payments.length === 0 ? (
                  <p>No payment recorded.</p>
                ) : (
                  order.payments.map((payment) => {
                    const isPochi =
                      payment.provider === "POCHI";

                    const hasSubmittedDetails =
                      Boolean(
                        payment.providerReference &&
                        payment.payerPhone,
                      );

                    const isPending =
                      payment.status === "PENDING";

                    const isUpdating =
                      updating === `payment-${payment.id}`;

                    return (
                      <div key={payment.id}>
                        <p>
                          <strong>
                            {payment.provider ||
                              payment.method ||
                              "Payment"}
                          </strong>{" "}
                          · {payment.status} ·{" "}
                          {money(payment.amount)}
                        </p>

                        {payment.payerPhone && (
                          <p>
                            M-PESA phone: {payment.payerPhone}
                          </p>
                        )}

                        {payment.providerReference && (
                          <p>
                            Transaction reference:{" "}
                            {payment.providerReference}
                          </p>
                        )}

                        {payment.checkoutRequestId && (
                          <p>
                            STK checkout request:{" "}
                            {payment.checkoutRequestId}
                          </p>
                        )}

                        {isPochi && isPending && (
                          <>
                            {hasSubmittedDetails ? (
                              <div className="admin-order-actions">
                                <p>
                                  <strong>
                                    Customer has submitted payment
                                    details. Verify against the
                                    owner's Pochi account.
                                  </strong>
                                </p>

                                <button
                                  type="button"
                                  className="admin-button"
                                  disabled={
                                    Boolean(updating)
                                  }
                                  onClick={() =>
                                    verifyPochiPayment(
                                      order.id,
                                      payment.id,
                                      "SUCCESSFUL",
                                    )
                                  }
                                >
                                  {isUpdating
                                    ? "Processing..."
                                    : "Verify payment"}
                                </button>

                                <button
                                  type="button"
                                  className="admin-button"
                                  disabled={
                                    Boolean(updating)
                                  }
                                  onClick={() =>
                                    verifyPochiPayment(
                                      order.id,
                                      payment.id,
                                      "FAILED",
                                    )
                                  }
                                >
                                  Reject payment
                                </button>
                              </div>
                            ) : (
                              <p>
                                Awaiting customer's Pochi payment
                                    details.
                              </p>
                            )}
                          </>
                        )}

                        {isPochi &&
                          payment.status === "SUCCESSFUL" && (
                            <p>
                              Payment successfully verified.
                            </p>
                          )}

                        {isPochi &&
                          payment.status === "FAILED" && (
                            <p>
                              Payment marked as unsuccessful.
                            </p>
                          )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="admin-order-delivery">
                <strong>Delivery details</strong>

                <p>
                  Recipient:{" "}
                  {order.recipientName || "Not provided"}
                </p>

                <p>
                  Contact:{" "}
                  {order.recipientPhone || "Not provided"}
                </p>

                <p>
                  County:{" "}
                  {order.deliveryCounty || "Not provided"}
                </p>

                <p>
                  Town:{" "}
                  {order.deliveryTown || "Not provided"}
                </p>

                <p>
                  Estate / Area:{" "}
                  {order.deliveryArea || "Not provided"}
                </p>

                <p>
                  Address:{" "}
                  {order.deliveryAddress || "Not provided"}
                </p>

                {order.deliveryApartment && (
                  <p>
                    Apartment / Unit:{" "}
                    {order.deliveryApartment}
                  </p>
                )}

                <p>
                  Landmark:{" "}
                  {order.deliveryLandmark || "Not provided"}
                </p>

                {order.deliveryInstructions && (
                  <p>
                    Delivery instructions:{" "}
                    {order.deliveryInstructions}
                  </p>
                )}
              </div>

              <div className="admin-order-summary">
                <p>Subtotal: {money(order.subtotal)}</p>
                <p>Delivery fee: {money(order.deliveryFee)}</p>
                <strong>Total: {money(order.total)}</strong>
              </div>

              <div className="admin-order-actions">
                <label>
                  Order status

                  <select
                    value={order.status}
                    disabled={
                      updating === order.id ||
                      Boolean(updating)
                    }
                    onChange={(event) =>
                      updateStatus(
                        order.id,
                        event.target.value,
                      )
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>

                {updating === order.id && (
                  <span>Saving...</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}