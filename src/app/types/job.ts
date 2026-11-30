// src/app/types/job.ts

export type RemoteEligibilityType =
  | "WORLDWIDE"
  | "COUNTRIES"
  | "REGIONS"
  | "CITIES"
  | "UNSPECIFIED";

export interface JobLocation {
  id?: string;
  locationId?: string;
  city?: string;
  state?: string;
  country?: string;
  countryCode?: string;
  locality?: string;
  postalCode?: string;
  isPrimary?: boolean;
}

export type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  experience: string;
  postedDate: string;
  salary: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: "YEAR" | "MONTH" | "HOUR";
  salaryIsDisclosed?: boolean;
  mail: string;
  companyLink: string;
  apply: string;
  description: string;
  views: number;
  emailCopyCount?: number;
  applicantCountry?: string;
  validThrough?: string;
  employmentType?: string;
  workMode?: string;
  category?: string;
  isTestData?: boolean;

  // Global structured location fields
  primaryCity?: string;
  primaryState?: string;
  primaryStateCode?: string;
  primaryCountry?: string;
  primaryCountryCode?: string;
  locality?: string;
  postalCode?: string;
  isMultiLocation?: boolean;
  physicalLocations?: JobLocation[];

  // Remote applicant eligibility (decoupled from office location)
  remoteEligibilityType?: RemoteEligibilityType;
  remoteEligibilityCountries?: string[];
  remoteEligibilityRegions?: Array<{ countryCode: string; region: string; regionCode?: string }>;
  remoteEligibilityCities?: Array<{ countryCode: string; region: string; city: string }>;

  // Headquarters / Office reference
  hqLocationId?: string;

  // Audit and review flags
  rawLocation?: string;
  workModeNotes?: string;
  requiresReview?: boolean;
  userId?: string;
  uploadedBy?: string;
  uploadedByEmail?: string;
  uploadedByAvatar?: string;
  status?: "published" | "draft" | "archived";
};
