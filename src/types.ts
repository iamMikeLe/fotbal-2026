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
  createdAt: string;
  team?: { id: number; documentId: string } | null;
};

export type GameMode = "two_teams" | "three_teams";

export type Team = {
  id: number;
  documentId: string;
  name: string;
  color?: string | null;
  players?: Player[];
};

export type Goal = {
  id: number;
  documentId: string;
  createdAt: string;
  player?: Player | null;
  round?: { id: number; documentId: string } | null;
  // Snapshotted team at the moment the goal was scored. Optional for legacy rows.
  team?: { id: number; documentId: string } | null;
  video?: StrapiMedia | null;
};

export type Round = {
  id: number;
  documentId: string;
  index: number;
  endedAt?: string | null;
  teamA?: { id: number; documentId: string } | null;
  teamB?: { id: number; documentId: string } | null;
  winner?: { id: number; documentId: string } | null;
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
  fullVideoUrl?: string | null;
  isOpen: boolean;
  paymentQr?: StrapiMedia | null;
  players?: Player[];
  createdAt: string;
  mode?: GameMode | null;
  teams?: Team[];
  rounds?: Round[];
  goals?: Goal[];
};

export type AuthUser = {
  id: number;
  username: string;
  email: string;
};
