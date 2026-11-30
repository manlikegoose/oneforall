
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";

const serviceOptions = [
  "Architecture",
  "Interior Architecture",
  "Materials & Specification",
  "Studio Consultation",
];

export default function ServiceEnquiry() {
  const [service, setService] = useState("Studio Consultation");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [projectLocation, setProjectLocation] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("Morning");
  const [projectDetails, setProjectDetails] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage(
      "Your enquiry preview is complete. Enquiry submission and appointment confirmation will be available when the ONEFORALL backend is connected."
    );
  }

  const today = new Date().toLocaleDateString("en-CA");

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
          interested in. The studio will be able to review your
          requirements and discuss the next steps.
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
              onChange={(event) => setService(event.target.value)}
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

          <div className="enquiry-fields-grid">
            <label>
              Full name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
                required
              />
            </label>

            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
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
                onChange={(event) => setProjectLocation(event.target.value)}
                placeholder="e.g. Nairobi, Kenya"
              />
            </label>
          </div>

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

          <div className="enquiry-form-heading">
            <span>04 — PREFERRED TIMING</span>
            <h2>When would you like to meet?</h2>
          </div>

          <p className="enquiry-hint">
            For consultations, select your preferred date and time.
            This is a request, not a confirmed appointment.
          </p>

          <div className="enquiry-fields-grid">
            <label>
              Preferred date
              <span className="enquiry-input-icon">
                <CalendarDays size={16} />
                <input
                  type="date"
                  min={today}
                  value={preferredDate}
                  onChange={(event) => setPreferredDate(event.target.value)}
                />
              </span>
            </label>

            <label>
              Preferred time
              <select
                value={preferredTime}
                onChange={(event) => setPreferredTime(event.target.value)}
              >
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Late afternoon</option>
              </select>
            </label>
          </div>

          <button type="submit" className="enquiry-submit">
            Send enquiry <ArrowRight size={17} />
          </button>

          {message && (
            <p className="enquiry-confirmation" role="status">
              {message}
            </p>
          )}

          <p className="enquiry-privacy">
            Your information will be used to respond to this enquiry.
            Secure submission will be enabled with the backend.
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
