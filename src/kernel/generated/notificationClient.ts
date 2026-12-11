import { kernelFetch, type KernelClientOptions } from "../kernelClient";

const BASE_PATH = "/api/notifications";

/** Chemin relatif au préfixe du service, ou chemin complet du noyau tel que listé dans API_USAGE.md. */
function resolve(path = "") {
  if (!path || path === "/") return BASE_PATH;
  if (path.startsWith("/api/")) return path;
  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}

export const notificationClient = {
  get<T>(path = "", options: KernelClientOptions = {}) {
    return kernelFetch<T>(resolve(path), options);
  },
  post<T>(path = "", body: unknown, options: KernelClientOptions = {}) {
    return kernelFetch<T>(resolve(path), { ...options, method: "POST", body: JSON.stringify(body) });
  }
};
