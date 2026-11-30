
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage(
      "Your sign-in form is ready. Secure authentication will be connected next."
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <span className="eyebrow">WELCOME BACK</span>

        <h1>Sign in.</h1>

        <p className="auth-intro">
          Welcome back to ONEFORALL. Sign in to view your
          orders, enquiries and consultations.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="signin-email">Email address</label>
          <input
            id="signin-email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="signin-password">Password</label>
          <input
            id="signin-password"
            type="password"
            placeholder="Your password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <div className="auth-forgot">
            <Link to="/forgot-password">Forgot password?</Link>
          </div>

          {message && (
            <p className="auth-message" role="status">
              {message}
            </p>
          )}

          <button type="submit" className="auth-submit">
            Sign in <ArrowRight size={17} />
          </button>
        </form>

        <p className="auth-switch">
          New to ONEFORALL?{" "}
          <Link to="/signup">Create an account</Link>
        </p>
      </section>

      <aside className="auth-image signin-image">
        <div>
          <span>ONEFORALL — NAIROBI</span>
          <h2>A considered approach to living.</h2>
        </div>
      </aside>
    </main>
  );
}
