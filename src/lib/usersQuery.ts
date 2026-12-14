import type { QueryFilter } from "mongoose";
import { escapeRegex, sanitizeString } from "@/lib/sanitize";
import { GENDERS, SPECIALTIES, STATUSES } from "@/lib/constants";
import type { IUser } from "@/models/User";

export interface UserFilters {
  search: string;
  city: string;
  gender: string;
  specialty: string;
  status: string;
}

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;

export function parseUserFilters(params: URLSearchParams): UserFilters {
  const pick = (key: string, allowed?: readonly string[]) => {
    const value = sanitizeString(params.get(key), 80);
    if (!value) return "";
    if (allowed && !allowed.includes(value)) return "";
    return value;
  };

  return {
    search: sanitizeString(params.get("search"), 120),
    city: pick("city"),
    gender: pick("gender", GENDERS),
    specialty: pick("specialty", SPECIALTIES),
    status: pick("status", STATUSES),
  };
}

export function parsePagination(params: URLSearchParams): {
  page: number;
  limit: number;
} {
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const rawLimit = Number.parseInt(
    params.get("limit") ?? String(DEFAULT_PAGE_SIZE),
    10,
  );
  const limit = Math.min(
    Math.max(Number.isFinite(rawLimit) ? rawLimit : DEFAULT_PAGE_SIZE, 1),
    MAX_PAGE_SIZE,
  );
  return { page, limit };
}

export function buildUserFilter(filters: UserFilters): QueryFilter<IUser> {
  const query: QueryFilter<IUser> = {};

  if (filters.search) {
    const safe = escapeRegex(filters.search);
    const rx = new RegExp(safe, "i");
    query.$or = [
      { name: rx },
      { email: rx },
      { phone: rx },
      { city: rx },
    ];
  }

  if (filters.city) {
    query.city = new RegExp(`^${escapeRegex(filters.city)}$`, "i");
  }
  if (filters.gender) query.gender = filters.gender as IUser["gender"];
  if (filters.specialty) query.specialty = filters.specialty as IUser["specialty"];
  if (filters.status) query.status = filters.status as IUser["status"];

  return query;
}

export function filtersFromSearchParams(params: URLSearchParams) {
  return {
    filters: parseUserFilters(params),
    ...parsePagination(params),
  };
}
