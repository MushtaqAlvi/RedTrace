export type PersonalStatus = "To do" | "In progress" | "Blocked" | "Done";

export const PERSONAL_STATUSES: PersonalStatus[] = [
  "To do",
  "In progress",
  "Blocked",
  "Done",
];

export const ACTIVITY_TYPES = [
  "Research",
  "Planning",
  "Work",
  "Review",
  "Communication",
  "Other",
] as const;

export interface Ticket {
  id: string;
  instanceUrl: string;
  issueId: number;
  subject: string;
  url: string;
  project?: string;
  redmineStatus?: string;
  createdAt?: string;
  updatedAt?: string;
  personalStatus: PersonalStatus;
  tags: string[];
  createdLocalAt: string;
  modifiedLocalAt: string;
}

export interface Note {
  id: string;
  ticketId: string;
  body: string;
  category: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WorkLog {
  id: string;
  ticketId: string;
  occurredAt: string;
  activityType: string;
  description: string;
  minutes: number;
}

export interface Todo {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  configuredOrigins: string[];
  customStatuses: string[];
  theme: "system" | "light" | "dark";
  retentionDays?: number;
}

export interface ExtractedTicket {
  issueId: number;
  subject: string;
  url: string;
  instanceUrl: string;
  project?: string;
  redmineStatus?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type TicketInput = Pick<
  Ticket,
  | "instanceUrl"
  | "issueId"
  | "subject"
  | "url"
  | "project"
  | "redmineStatus"
  | "personalStatus"
  | "tags"
>;
