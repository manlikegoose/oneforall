
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Send } from "lucide-react";
import InnerHeader from "../Components/InnerHeader";
import { services } from "../data/services";

export default function ServiceDetails() {
  const { id } = useParams<{ id: string }>();
  const service = services.find((item) => item.id === id);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [project, setProject] = useState("");
  const [submitted, setSubmitted] = useState(false);

  if (!service) {
    return (
      <div className="page-container">
        <InnerHeader />
        <section className="service-not-found">
          <h1>Service not found</h1>
          <Link to="/services">Back to Services</Link>
        </section>
      </div>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="page-container">
      <InnerHeader />

      <section className="service-details-page">
        <Link to="/services" className="back-to-shop">
          <ArrowLeft size={18} />
          Back to Services
        </Link>

        <div className="service-details-layout">
          <div className="service-details-image">
            <img src={service.image} alt={service.name} />
          </div>

          <div className="service-details-info">
            <span className="service-category">
              {service.category}
            </span>

            <h1>{service.name}</h1>
            <p>{service.description}</p>

            <p>
              Every project is different. Share a little about
              what you have in mind and the ONEFORALL team can
              review your enquiry.
            </p>
          </div>
        </div>

        <div className="service-enquiry">
          <div>
            <span className="eyebrow">LET'S TALK</span>
            <h2>Enquire about this service</h2>
            <p>
              Tell us about your project. We'll use these details
              to understand what support you need.
            </p>
          </div>

          {submitted ? (
            <div className="enquiry-success">
              <h3>Thank you for your enquiry.</h3>
              <p>
                Your details have been entered successfully in
                this demo. The form is not connected to a server
                yet, so your enquiry has not been sent.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
              >
                Edit enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="service-form">
              <label htmlFor="enquiry-name">Your name</label>
              <input
                id="enquiry-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter your name"
                required
              />

              <label htmlFor="enquiry-email">Email address</label>
              <input
                id="enquiry-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />

              <label htmlFor="enquiry-project">
                Tell us about your project
              </label>
              <textarea
                id="enquiry-project"
                value={project}
                onChange={(event) => setProject(event.target.value)}
                placeholder="Describe your project, ideas or requirements..."
                rows={5}
                required
              />

              <button type="submit">
                Submit enquiry <Send size={17} />
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
