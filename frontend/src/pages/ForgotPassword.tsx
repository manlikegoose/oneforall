
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim()) {
      setMessage("Please enter your email address.");
      return;
    }

    setMessage(
      "Password recovery will be available once secure account services are connected."
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div className="auth-intro">
          <span className="eyebrow">ACCOUNT RECOVERY</span>
          <h1>Find your way back.</h1>
          <p>
            Enter the email address associated with your ONEFORALL account.
            We'll enable password recovery when account services are connected.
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
            required
          />

          <button type="submit" className="auth-submit">
            Continue <ArrowRight size={17} />
          </button>

          {message && (
            <p className="auth-message" role="status">
              {message}
            </p>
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

      <div className="auth-image signin-image" aria-label="Interior design photograph" />
    </main>
  );
}
