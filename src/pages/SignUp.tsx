
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function SignUp() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Your password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }

    setMessage(
      "Your details are ready. Account creation will be enabled when secure authentication is connected."
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <span className="eyebrow">JOIN ONEFORALL</span>

        <h1>Create your account.</h1>

        <p className="auth-intro">
          Create an account to keep track of your orders,
          enquiries and design consultations.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="signup-name">Full name</label>
          <input
            id="signup-name"
            type="text"
            placeholder="Your full name"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />

          <label htmlFor="signup-email">Email address</label>
          <input
            id="signup-email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="signup-password">Password</label>
          <input
            id="signup-password"
            type="password"
            placeholder="At least 8 characters"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />

          <label htmlFor="signup-confirm-password">
            Confirm password
          </label>
          <input
            id="signup-confirm-password"
            type="password"
            placeholder="Enter your password again"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />

          {message && (
            <p className="auth-message" role="status">
              {message}
            </p>
          )}

          <button type="submit" className="auth-submit">
            Create account <ArrowRight size={17} />
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{" "}
          <Link to="/signin">Sign in</Link>
        </p>

        <p className="auth-legal">
          By creating an account, you agree to our terms
          and privacy policy.
        </p>
      </section>

      <aside className="auth-image signup-image">
        <div>
          <span>ONEFORALL — NAIROBI</span>
          <h2>Thoughtful spaces begin here.</h2>
        </div>
      </aside>
    </main>
  );
}
