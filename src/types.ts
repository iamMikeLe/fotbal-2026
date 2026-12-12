// Strapi v5 entity types
export type StrapiMedia = {
  id: number;
  documentId: string;
  url: string;
  name: string;
};

export type Player = {
  id: number;
  documentId: string;
  name: string;
  phone?: string | null;
  paid: boolean;
  canceled: boolean;
  waitlisted?: boolean; // in the queue for a full session; missing on servers before the waitlist
  createdAt: string;
};

export type Session = {
  id: number;
  documentId: string;
  title: string;
  description?: string | null;
  date?: string | null;
  endDate?: string | null;
  location?: string | null;
  capacity: number;
  paymentInfo?: string | null;
  price?: number | null; // whole crowns per player; missing until server-strapi has the field
  fullVideoUrl?: string | null;
  isOpen: boolean;
  paymentQr?: StrapiMedia | null;
  players?: Player[];
  createdAt: string;
};

export type AuthUser = {
  id: number;
  username: string;
  email: string;
};
