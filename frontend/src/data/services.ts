
export interface Service {
  id: string;
  number: string;
  name: string;
  category: string;
  description: string;
  image: string;
  price: string;
  deliverables: string[];
  duration: string;
}

export const services: Service[] = [
  {
    id: "architecture",
    number: "01",
    name: "Architecture",
    category: "ARCHITECTURAL SERVICES",
    description:
      "Architectural thinking for houses, courtyards and small public buildings. From the first site and brief study to concept development, construction drawings and site oversight, we shape spaces around their setting and purpose.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200",
    price: "From KSh 585,000 per project",
    deliverables: [
      "Site & brief study",
      "Concept design",
      "Construction drawings",
      "Site oversight",
    ],
    duration: "Project dependent",
  },
  {
    id: "interior-architecture",
    number: "02",
    name: "Interior Architecture",
    category: "INTERIOR SERVICES",
    description:
      "Considered interior spaces shaped through spatial planning, bespoke joinery, lighting and material selection. We bring together the elements that make a room feel coherent, functional and enduring.",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200",
    price: "From KSh 415,000 per project",
    deliverables: [
      "Spatial planning",
      "Bespoke joinery",
      "Lighting design",
      "Finishes schedule",
    ],
    duration: "Project dependent",
  },
  {
    id: "materials-specification",
    number: "03",
    name: "Materials & Specification",
    category: "MATERIALS SERVICES",
    description:
      "A carefully developed material palette and specification pack for your project. We bring together plaster, stone, timber, tile and hardware through considered samples, technical information and supplier introductions.",
    image:
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1200",
    price: "From KSh 235,000 per commission",
    deliverables: [
      "Material palette",
      "Sample set",
      "Specification pack",
      "Supplier introductions",
    ],
    duration: "Commission dependent",
  },
  {
    id: "studio-consultation",
    number: "04",
    name: "Studio Consultation",
    category: "STUDIO SERVICES",
    description:
      "A focused conversation about a space, project or unresolved design detail. Bring your plans, questions and references. We will explore possibilities and provide considered direction for your next steps.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200",
    price: "KSh 23,500 per 90 minutes",
    deliverables: [
      "90-minute session",
      "Written summary",
      "Revision notes",
    ],
    duration: "90 minutes",
  },
];
