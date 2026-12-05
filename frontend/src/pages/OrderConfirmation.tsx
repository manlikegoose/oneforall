
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCart } from "../context/CartContext";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;

type OrderStatus = {
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  amount: string;
};

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const { clearCart } = useCart();

  const [order, setOrder] = useState<OrderStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderId) {
      setError("Order reference is missing.");
      setLoading(false);
      return;
    }

    let active = true;
    let timeout: ReturnType<typeof setTimeout>;

    const checkPayment = async () => {
      try {
        const response = await fetch(
          `${API}/payment-status/${encodeURIComponent(orderId)}`,
          { credentials: "include" }
        );

        if (!response.ok) {
          throw new Error("Unable to retrieve order status.");
        }

        const data: OrderStatus = await response.json();

        if (!active) return;

        setOrder(data);
        setError("");
        setLoading(false);

        if (data.paymentStatus === "SUCCESSFUL") {
          clearCart();
          return;
        }

        if (data.paymentStatus === "FAILED") {
          return;
        }

        timeout = setTimeout(checkPayment, 4000);
      } catch {
        if (!active) return;

        setError("We are having trouble checking your payment. Retrying...");
        setLoading(false);
        timeout = setTimeout(checkPayment, 4000);
      }
    };

    checkPayment();

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [orderId, clearCart]);

  const successful = order?.paymentStatus === "SUCCESSFUL";
  const failed = order?.paymentStatus === "FAILED";

  return (
    <main className="min-h-screen bg-[#f7f5f0] px-6 py-20">
      <div className="mx-auto max-w-2xl">
        <div className="border border-black/10 bg-white p-8 md:p-12">
          <p className="mb-5 text-xs uppercase tracking-[0.25em] text-neutral-500">
            ONEFORALL · ORDER UPDATE
          </p>

          {loading ? (
            <h1 className="text-3xl font-light">Checking your order...</h1>
          ) : successful ? (
            <>
              <h1 className="text-3xl font-light">Payment confirmed.</h1>
              <p className="mt-4 text-neutral-600">
                Thank you. Your order has been received successfully.
              </p>
            </>
          ) : failed ? (
            <>
              <h1 className="text-3xl font-light">Payment not completed.</h1>
              <p className="mt-4 text-neutral-600">
                Your payment was not confirmed. Please contact the studio for
                assistance before attempting another payment.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-light">Awaiting payment.</h1>
              <p className="mt-4 text-neutral-600">
                Check your phone for the M-Pesa payment prompt. This page will
                update automatically when payment is confirmed.
              </p>
            </>
          )}

          {error && (
            <p className="mt-4 text-sm text-amber-700">{error}</p>
          )}

          {order && (
            <div className="mt-10 space-y-4 border-t border-black/10 pt-6">
              <div className="flex justify-between gap-4">
                <span className="text-sm text-neutral-500">Order reference</span>
                <span className="text-sm">{order.orderNumber}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-sm text-neutral-500">Payment</span>
                <span className="text-sm">{order.paymentStatus}</span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-sm text-neutral-500">Order status</span>
                <span className="text-sm">{order.orderStatus}</span>
              </div>

              <div className="flex justify-between gap-4 border-t border-black/10 pt-4">
                <span className="text-sm text-neutral-500">Total</span>
                <span className="text-lg">
                  KSh {Number(order.amount).toLocaleString("en-KE")}
                </span>
              </div>
            </div>
          )}

          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              to="/account"
              className="bg-black px-6 py-3 text-sm text-white"
            >
              My account
            </Link>

            <Link
              to="/shop"
              className="border border-black/20 px-6 py-3 text-sm"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
