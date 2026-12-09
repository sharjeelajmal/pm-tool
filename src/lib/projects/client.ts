// Browser-side API client for the Projects (portfolio) module. Every call throws on failure.
import type { ProjectDTO, ProjectInput, ProjectShare, ProjectStats, ShareInput } from "@/lib/projects/types";

type Json = Record<string, unknown>;

async function call<T>(url: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    cache: "no-store",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({ success: false, error: `Request failed (${res.status})` }));
  if (!data.success) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

function qs(params: Record<string, string | number | undefined | null>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export interface ProjectQueryParams {
  q?: string;
  status?: string;
  type?: string;
}

/** Uploads one file to POST /api/upload and resolves with its public URL. Reports progress 0–1. */
export function uploadFile(file: File, onProgress?: (fraction: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const form = new FormData();
    form.append("file", file);
    xhr.open("POST", "/api/upload");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      const data = (xhr.response || {}) as { url?: string; error?: string };
      if (xhr.status >= 200 && xhr.status < 300 && data.url) resolve(data.url);
      else reject(new Error(data.error || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Upload failed — check your connection"));
    xhr.onabort = () => reject(new Error("Upload cancelled"));
    xhr.send(form);
  });
}

/** Absolute URL of the public client showcase for a share token. */
export function showcaseUrl(token: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/showcase/${token}`;
}

export const projectsApi = {
  list: (params: ProjectQueryParams = {}) =>
    call<{ projects: ProjectDTO[]; stats: ProjectStats }>(`/api/projects${qs(params as Record<string, string>)}`),
  get: (id: string) => call<{ project: ProjectDTO }>(`/api/projects/${id}`),
  create: (data: ProjectInput) => call<{ project: ProjectDTO }>("/api/projects", "POST", data),
  update: (id: string, data: Partial<ProjectInput>) => call<{ project: ProjectDTO }>(`/api/projects/${id}`, "PUT", data),
  remove: (id: string) => call<Json>(`/api/projects/${id}`, "DELETE"),
  duplicate: (id: string) => call<{ project: ProjectDTO }>(`/api/projects/${id}/duplicate`, "POST"),
  share: (id: string, data: ShareInput) => call<{ share: ProjectShare }>(`/api/projects/${id}/share`, "PUT", data),
  sample: () => call<{ project: ProjectDTO }>("/api/projects/sample", "POST"),
  upload: uploadFile,
};
