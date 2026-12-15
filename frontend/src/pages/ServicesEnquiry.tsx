
import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const API = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`;

const serviceOptions = [
  "Architecture",
  "Interior Architecture",
  "Materials & Specification",
  "Studio Consultation",
];

const consultationTimes = [
  { value: "09:00", label: "9:00 AM" },
  { value: "11:00", label: "11:00 AM" },
  { value: "13:00", label: "1:00 PM" },
  { value: "15:00", label: "3:00 PM" },
];

export default function ServiceEnquiry() {
  const { user, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();

  const requestedService = searchParams.get("service");
  const initialService = serviceOptions.find(
    (option) =>
      option.toLowerCase() === requestedService?.toLowerCase()
  ) || "Studio Consultation";

  const [service, setService] = useState(initialService);
  const [phone, setPhone] = useState("");
  const [projectLocation, setProjectLocation] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("09:00");
  const [projectDetails, setProjectDetails] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isConsultation = service === "Studio Consultation";

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Nairobi",
  }).format(new Date());

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!user) {
      setError(
        isConsultation
          ? "Please sign in to book a studio consultation."
          : "Please sign in to submit your service enquiry."
      );
      return;
    }

    if (!phone.trim()) {
      setError("Please provide your phone number.");
      return;
    }

    if (isConsultation && !preferredDate) {
      setError("Please select your preferred appointment date.");
      return;
    }

    if (isConsultation && preferredDate < today) {
      setError("Please select a future appointment date.");
      return;
    }

    setSubmitting(true);

    try {
      if (isConsultation) {
        const response = await fetch(`${API}/account/bookings`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            date: preferredDate,
            time: preferredTime,
            phone: phone.trim(),
            projectLocation: projectLocation.trim(),
            projectDetails: projectDetails.trim(),
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to submit your consultation booking."
          );
        }

        setMessage(
          "Your consultation booking request has been received. You can view its status in your account."
        );

        setPreferredDate("");
        setPreferredTime("09:00");
        setProjectDetails("");
      } else {
        const response = await fetch(`${API}/enquiries`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            projectType: service,
            location: projectLocation.trim(),
            phone: phone.trim(),
            message: projectDetails.trim(),
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to submit your service enquiry."
          );
        }

        setMessage(
          "Your service enquiry has been received. The studio will review your brief and be in touch."
        );

        setProjectDetails("");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) {
    return (
      <main className="service-enquiry-page">
        <p>Checking your account...</p>
      </main>
    );
  }

  return (
    <main className="service-enquiry-page">
      <Link to="/services" className="enquiry-back">
        <ArrowLeft size={16} /> Back to services
      </Link>

      <section className="enquiry-intro">
        <span className="eyebrow">WORK WITH ONEFORALL</span>
        <h1>Let's begin with a conversation.</h1>
        <p>
          Tell us a little about your project or the service you're
          interested in. The studio will review your requirements
          and discuss the next steps.
        </p>
      </section>

      <div className="enquiry-layout">
        <form className="enquiry-form" onSubmit={handleSubmit}>
          <div className="enquiry-form-heading">
            <span>01 — YOUR REQUIREMENT</span>
            <h2>What can we help you with?</h2>
          </div>

          <label>
            Select a service
            <select
              value={service}
              onChange={(event) => {
                setService(event.target.value);
                setError("");
                setMessage("");
              }}
            >
              {serviceOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <div className="enquiry-form-heading">
            <span>02 — YOUR DETAILS</span>
            <h2>How can we reach you?</h2>
          </div>

          {user ? (
            <div className="enquiry-fields-grid">
              <label>
                Full name
                <input value={user.name} readOnly />
              </label>

              <label>
                Email address
                <input value={user.email} readOnly />
              </label>

              <label>
                Phone number
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+254 7XX XXX XXX"
                  required
                />
              </label>

              <label>
                Project location
                <input
                  value={projectLocation}
                  onChange={(event) =>
                    setProjectLocation(event.target.value)
                  }
                  placeholder="e.g. Nairobi, Kenya"
                />
              </label>
            </div>
          ) : (
            <div className="account-empty">
              <p>
                Sign in to submit an enquiry or book a consultation.
                Your name and email will be taken from your account.
              </p>
              <Link to="/signin">
                Sign in to continue <ArrowRight size={15} />
              </Link>
            </div>
          )}

          <div className="enquiry-form-heading">
            <span>03 — PROJECT INFORMATION</span>
            <h2>Tell us about your project.</h2>
          </div>

          <label>
            Project details
            <textarea
              value={projectDetails}
              onChange={(event) => setProjectDetails(event.target.value)}
              placeholder="Share your brief, requirements, ideas or questions..."
              rows={6}
              required
            />
          </label>

          {isConsultation && (
            <>
              <div className="enquiry-form-heading">
                <span>04 — APPOINTMENT</span>
                <h2>Choose your consultation time.</h2>
              </div>

              <p className="enquiry-hint">
                Studio consultations last 90 minutes. All times are
                Nairobi local time (EAT). Your request will be
                confirmed by the studio.
              </p>

              <div className="enquiry-fields-grid">
                <label>
                  Appointment date
                  <span className="enquiry-input-icon">
                    <CalendarDays size={16} />
                    <input
                      type="date"
                      min={today}
                      value={preferredDate}
                      onChange={(event) =>
                        setPreferredDate(event.target.value)
                      }
                      required
                    />
                  </span>
                </label>

                <label>
                  Available start time
                  <select
                    value={preferredTime}
                    onChange={(event) =>
                      setPreferredTime(event.target.value)
                    }
                  >
                    {consultationTimes.map((slot) => (
                      <option key={slot.value} value={slot.value}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          )}

          <button
            type="submit"
            className="enquiry-submit"
            disabled={submitting || !user}
          >
            {submitting
              ? "Submitting..."
              : isConsultation
                ? "Request consultation"
                : "Send enquiry"}
            <ArrowRight size={17} />
          </button>

          {message && (
            <p className="enquiry-confirmation" role="status">
              {message}
            </p>
          )}

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <p className="enquiry-privacy">
            Your information will be used to respond to your
            {isConsultation ? " consultation request." : " service enquiry."}
          </p>
        </form>

        <aside className="enquiry-aside">
          <span className="eyebrow">THE ATELIER</span>
          <h2>Good work begins with understanding the brief.</h2>
          <p>
            Whether you're planning a new building, shaping an
            interior, selecting materials or resolving a design
            question, we welcome a considered conversation.
          </p>

          <div className="enquiry-aside-detail">
            <span>STUDIO</span>
            <p>Nairobi, Kenya</p>
          </div>

          <div className="enquiry-aside-detail">
            <span>EMAIL</span>
            <a href="mailto:studio@oneforall.design">
              studio@oneforall.design
            </a>
          </div>

          <div className="enquiry-aside-detail">
            <span>CONSULTATION</span>
            <p>90 minutes · KSh 23,500</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
