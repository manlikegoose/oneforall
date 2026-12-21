
export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  description: string;
  featured?: boolean;
  stock?: number;
}

export const products: Product[] = [
  {
    id: "art-001",
    name: "Abstract Canvas Art",
    category: "Art",
    price: 8500,
    image: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=800",
    description: "A contemporary abstract artwork designed to bring character and creativity into your space.",
    featured: true,
  },
  {
    id: "chair-001",
    name: "Modern Accent Chair",
    category: "Furniture",
    price: 28500,
    image: "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800",
    description: "A stylish accent chair that combines comfort and modern design.",
    featured: true,
  },
  {
    id: "lamp-001",
    name: "Minimalist Table Lamp",
    category: "Lighting",
    price: 6500,
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800",
    description: "A minimalist lighting piece for warm and comfortable interiors.",
    featured: true,
  },
  {
    id: "decor-001",
    name: "Ceramic Decorative Vase",
    category: "Decor",
    price: 4200,
    image: "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=800",
    description: "A decorative ceramic vase for shelves, tables and styled interiors.",
    featured: true,
  },
];

export const categories = [
  "All",
  "Art",
  "Interiors",
  "Architecture",
  "Services",
];

export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(price);
};
