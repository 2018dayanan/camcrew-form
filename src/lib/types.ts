export interface AdminUser {
  id: string;
  name: string;
  email: string;
  userrole: "superadmin" | "admin";
  createdAt: string;
}

export interface CrewUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  description: string;
  gender: string;
  age: number;
  city: string;
  specialty: string;
  experienceYears: number | null;
  equipment: string;
  portfolioUrl: string;
  availability: string;
  status: string;
  adminNotes: string;
  consent: boolean;

  // Casting submission fields.
  segment: string | null;
  scriptId: string | null;
  videoPublicLink: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface CountBucket {
  key: string;
  count: number;
}

export interface StatsResponse {
  total: number;
  newThisWeek: number;
  bySpecialty: CountBucket[];
  byCity: CountBucket[];
  byStatus: CountBucket[];
}
