import "server-only";
import { parsePageSizeOverride } from "./articles/pagination";
export const SERVER_ENV = {
    openrouterApiKey: process.env.OPENROUTER_API_KEY ?? "",
    openrouterModel: process.env.OPENROUTER_MODEL ?? "openrouter/free",
    // TESTS ONLY (the E2E fake OpenRouter, tests/e2e/support/mock-openrouter.ts). Empty = the
    // official API. Never set it in a deployment: every prompt would go to that host.
    openrouterBaseUrl: process.env.OPENROUTER_BASE_URL ?? "",
    // TESTS ONLY (playwright.config.ts sets 1: the demo has 2 articles, i.e. 2 listing pages).
    // Replaces the page size of EVERY collection. Never set it in a deployment. Invalid => throws.
    collectionPageSize: parsePageSizeOverride(process.env.COLLECTION_PAGE_SIZE),
} as const;
