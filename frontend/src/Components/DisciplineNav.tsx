
import { Link, useLocation } from "react-router-dom";
import {
  Building2,
  Utensils,
  Shirt,
  BriefcaseBusiness,
} from "lucide-react";

const disciplines = [
  {
    label: "Architecture",
    icon: Building2,
    href: "/shop?discipline=architecture",
  },
  {
    label: "Food",
    icon: Utensils,
    href: "/shop?discipline=food",
  },
  {
    label: "Clothing",
    icon: Shirt,
    href: "/shop?discipline=clothing",
  },
  {
    label: "Services",
    icon: BriefcaseBusiness,
    href: "/services",
  },
];

export default function DisciplineNav() {
  const location = useLocation();

  function isActive(label: string) {
    if (label === "Services") {
      return location.pathname.startsWith("/services");
    }

    const currentDiscipline = new URLSearchParams(
      location.search
    ).get("discipline");

    return (
      location.pathname === "/shop" &&
      currentDiscipline === label.toLowerCase()
    );
  }

  return (
    <nav className="discipline-nav" aria-label="ONEFORALL disciplines">
      {disciplines.map(({ label, icon: Icon, href }) => (
        <Link
          key={label}
          to={href}
          className={`discipline-nav-link ${
            isActive(label) ? "active" : ""
          }`}
          aria-current={isActive(label) ? "page" : undefined}
        >
          <Icon size={19} strokeWidth={1.7} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
