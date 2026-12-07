
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/auth`;

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [resetUrl, setResetUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setResetUrl("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to request password recovery.");
      }

      setMessage(data.message);
      setResetUrl(data.developmentResetUrl || "");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div className="auth-intro">
          <span className="eyebrow">ACCOUNT RECOVERY</span>
          <h1>Find your way back.</h1>
          <p>
            Enter the email address associated with your ONEFORALL account.
            We'll help you reset your password.
          </p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? "Requesting..." : "Continue"}
            {!loading && <ArrowRight size={17} />}
          </button>

          {error && (
            <p className="auth-error" role="alert">{error}</p>
          )}

          {message && (
            <p className="auth-message" role="status">{message}</p>
          )}

          {resetUrl && (
            <div className="auth-message">
              <p>Local development reset link:</p>
              <a href={resetUrl}>Continue to reset your password</a>
            </div>
          )}

          <p className="auth-switch">
            Remembered your password? <Link to="/signin">Sign in</Link>
          </p>

          <Link to="/signin" className="auth-forgot">
            <ArrowLeft size={15} /> Back to sign in
          </Link>
        </form>

        <p className="auth-legal">
          ONEFORALL · Architecture · Interiors · Objects
        </p>
      </section>

      <div
        className="auth-image signin-image"
        aria-label="Interior design photograph"
      />
    </main>
  );
}
