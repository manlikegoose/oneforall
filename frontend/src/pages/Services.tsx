
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { services } from "../data/services";

export default function Services() {
  return (
    <div className="page-container">

      <section className="services-page">
        <div className="services-intro">
          <span className="eyebrow">WHAT WE DO</span>
          <h1>Thoughtful services.<br />Meaningful spaces.</h1>
          <p>
            From early ideas to carefully curated spaces,
            ONEFORALL offers creative and professional services
            across art and the built environment.
          </p>
        </div>

        <div className="services-grid">
          {services.map((service) => (
            <article className="service-card" key={service.id}>
              <Link to={`/services/${service.id}`}>
                <div className="service-card-image">
                  <img src={service.image} alt={service.name} />
                  <span className="service-card-arrow">
                    <ArrowUpRight size={22} />
                  </span>
                </div>

                <div className="service-card-content">
                  <span className="service-category">
                    {service.category}
                  </span>

                  <h2>{service.name}</h2>
                  <p>{service.description}</p>

                  <span className="service-learn-more">
                    Explore service <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            </article>
          ))}
        </div>

        <div className="services-contact">
          <span className="eyebrow">HAVE A PROJECT IN MIND?</span>
          <h2>Let's make something meaningful.</h2>
          <p>
            Tell us what you're working on and let's explore
            how ONEFORALL can help.
          </p>
          <Link to="/enquiry" className="service-enquire">
            Discuss a project <ArrowUpRight size={16} />
          </Link>
          <Link to="/enquiry">Book a studio consultation</Link>
          <small>
            Replace this email with your official business email
            before launch.
          </small>
        </div>
      </section>
    </div>
  );
}
