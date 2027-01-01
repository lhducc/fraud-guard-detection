import { z } from "zod";

// Actuator is operational metadata, outside the business OpenAPI contract.
const health = z.object({ status: z.literal("UP") });
export async function checkHealth({ signal }: { signal: AbortSignal }) {
  const url = new URL(
    "/actuator/health",
    import.meta.env.VITE_API_URL || window.location.origin,
  );
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Health check failed");
  return health.parse(await response.json());
}
