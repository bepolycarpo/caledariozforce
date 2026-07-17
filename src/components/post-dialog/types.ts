import type { DriveLink } from "@/lib/posts";

/**
 * Shape do estado interno do formulário do PostDialog.
 * Espelha exatamente o objeto usado hoje em PostDialog.tsx — não altere sem
 * refletir a mesma mudança no shell e no `handleSave`.
 */
export interface PostFormState {
  title: string;
  date: string;
  time: string;
  type: string;
  status: string;
  owner: string;
  campaign: string;
  caption: string;
  notes: string;
  updated_by: string;
  cover_url: string;
  drive_links: DriveLink[];
  completed: boolean;
  platforms: string[];
  birthday_user_ids: string[];
  script_id: string | null;
}

/** Handler que aceita atualizações parciais do formulário. */
export type PostFormPatch = (patch: Partial<PostFormState>) => void;
