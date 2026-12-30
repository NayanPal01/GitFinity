import type { Avatar } from "./avatar";

export interface Details {
  displayName: string;
  profession: string;
  location: string;
  bio: string;
  availability: string;
  skills: string[];
  linkedin: string;
  website: string;
  showGithub: boolean;
}

export interface Project {
  title: string;
  description: string;
  repository: string;
  demo: string;
}

export interface Profile extends Omit<Details, "showGithub"> {
  projects: Project[];
  handle: string;
  github: string | null;
  avatar: Avatar | null;
  revision?: string;
  isPublic?: boolean;
}

export type Changes = Details | { isPublic: boolean } | { avatar: Avatar } | { projects: Project[] };
export const ownerPath = "/api/v1/me/profile";

export async function update(revision: string, changes: Changes): Promise<Profile> {
  const response = await fetch(ownerPath, {
    method: "PATCH", headers: { "Content-Type": "application/json", "X-GitFinity": "1" },
    body: JSON.stringify({ revision, changes }), signal: AbortSignal.timeout(15000),
  });
  if (response.status === 409) throw new Error("This profile changed elsewhere. Reload before saving.");
  if (response.status === 401) throw new Error("Your session expired. Reload to sign in again.");
  if (response.status === 422) throw new Error("Check the fields and use valid HTTPS links.");
  if (response.status === 429) throw new Error("Too many requests. Wait a minute before saving.");
  if (!response.ok) throw new Error("Save failed. Please retry.");
  return response.json();
}

export function errorMessage(error: unknown) {
  return error instanceof Error && error.constructor === Error ? error.message : "Connection interrupted. Reload to check your changes.";
}
