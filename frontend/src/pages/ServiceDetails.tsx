
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { services } from "../data/services";

export default function ServiceDetails() {
  const { id } = useParams<{ id: string }>();
  const service = services.find((item) => item.id === id);

  if (!service) {
    return (
      <main className="service-not-found">
        <h1>Service not found.</h1>
        <p>This service may have been moved.</p>
        <Link to="/services" className="primary-button">
          Back to services
        </Link>
      </main>
    );
  }

  return (
    <main className="service-detail-editorial">
      <Link to="/services" className="service-detail-back">
        <ArrowLeft size={16} />
        Back to services
      </Link>

      <section className="service-detail-hero">
        <div className="service-detail-copy">
          <span className="eyebrow">
            CHAPTER 05 — SERVICE {service.number}
          </span>

          <h1>{service.name}</h1>

          <p className="service-detail-category">
            {service.category}
          </p>

          <p className="service-detail-description">
            {service.description}
          </p>

          <p className="service-detail-price">
            {service.price}
          </p>

          <Link
            to={`/enquire?service=${service.id}`}
            className="service-detail-cta"
          >
            Discuss this service <ArrowRight size={17} />
          </Link>
        </div>

        <div className="service-detail-image">
          <img src={service.image} alt={service.name} />
        </div>
      </section>

      <section className="service-deliverables-section">
        <div>
          <span className="eyebrow">THE COMMISSION</span>
          <h2>What's included.</h2>
          <p>
            Each engagement is shaped around the requirements
            and character of the individual project.
          </p>
        </div>

        <div className="service-deliverables-list">
          {service.deliverables.map((item, index) => (
            <div className="service-deliverable" key={item}>
              <span>0{index + 1}</span>
              <p>{item}</p>
              <Check size={17} />
            </div>
          ))}
        </div>
      </section>

      <section className="service-duration-section">
        <span className="eyebrow">TIMELINE</span>
        <h2>Considered work takes time.</h2>
        <p>{service.duration}</p>
        <p>
          The scope, timeline and final proposal will be discussed
          with the studio before a commission begins.
        </p>
      </section>

      <section className="service-detail-bottom">
        <span className="eyebrow">BEGIN A CONVERSATION</span>
        <h2>Have a project in mind?</h2>
        <p>
          Tell us what you're working on and how we can help.
        </p>
        <Link to={`/enquiry?service=${service.id}`}>
          Enquire with the atelier <ArrowRight size={17} />
        </Link>
      </section>
    </main>
  );
}
