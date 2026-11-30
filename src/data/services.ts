
export interface Service {
  id: string;
  name: string;
  category: string;
  description: string;
  image: string;
  startingPrice?: number;
}

export const services: Service[] = [
  {
    id: "consultation",
    name: "Design Consultation",
    category: "Consultation",
    description:
      "One-on-one professional guidance for your art, interior or architectural project.",
    image:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=800",
  },
  {
    id: "feasibility-study",
    name: "Architecture Feasibility Study",
    category: "Architecture",
    description:
      "An initial assessment of a proposed architectural project, considering site conditions, constraints and development possibilities.",
    image:
      "https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=800",
  },
  {
    id: "art-curation",
    name: "Art Curation",
    category: "Art",
    description:
      "Thoughtful selection and arrangement of artworks for residential, commercial and hospitality spaces.",
    image:
      "https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?w=800",
  },
  {
    id: "art-sourcing",
    name: "Art Sourcing",
    category: "Art",
    description:
      "Discover and source artworks that align with your project's aesthetic, space and budget.",
    image:
      "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=800",
  },
];
