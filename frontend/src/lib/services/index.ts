import { USE_MOCK } from "@/lib/env";
import type { Services } from "./contracts";
import { mockApi } from "./mock";
import { restApi } from "./rest";

/**
 * The app talks only to this object. Flip NEXT_PUBLIC_USE_MOCK (and set
 * NEXT_PUBLIC_API_BASE_URL) to switch between the mock and REST layers.
 */
export const api: Services = USE_MOCK ? mockApi : restApi;

export { USE_MOCK };
export type { Services };
