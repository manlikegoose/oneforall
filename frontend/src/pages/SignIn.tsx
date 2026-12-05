
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/auth`;

export default function SignIn() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Sign in failed.");
      }

      const sessionResponse = await fetch(`${API}/me`, {
        credentials: "include",
      });

      const sessionData = await sessionResponse.json();

      if (!sessionResponse.ok) {
        throw new Error("Your session could not be verified.");
      }

      await refreshUser();

      const user = sessionData.user ?? sessionData;

      navigate(user.role === "ADMIN" ? "/admin" : "/", {
        replace: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="auth-eyebrow">ONEFORALL · YOUR ACCOUNT</p>
        <h1>Welcome back.</h1>
        <p className="auth-description">
          Sign in to continue to your account.
        </p>

        {error && <p className="auth-error" role="alert">{error}</p>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Email address
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="auth-footer">
          <Link to="/forgot-password">Forgot your password?</Link>
        </p>

        <p className="auth-footer">
          New to ONEFORALL? <Link to="/signup">Create an account</Link>
        </p>
      </section>

      <aside className="auth-image signin-image">
        <div>
          <span>ONEFORALL · NAIROBI</span>
          <h2>Space, light, and the materials we keep.</h2>
        </div>
      </aside>
    </main>
  );
}
