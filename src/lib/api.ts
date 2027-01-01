export interface HelloResponse {
  message: string;
  service: string;
  version: string;
  timestamp: string;
}

export interface HealthResponse {
  status: "ok" | "unavailable";
  database: "ok" | "unavailable";
}

function getClientApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");
}

function getServerApiBaseUrl(): string {
  return (
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:8000"
  ).replace(/\/$/, "");
}

export async function fetchHello(serverSide = false): Promise<HelloResponse> {
  const baseUrl = serverSide ? getServerApiBaseUrl() : getClientApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/hello`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Hello API returned ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as HelloResponse;
}

export async function fetchHealth(serverSide = false): Promise<HealthResponse> {
  const baseUrl = serverSide ? getServerApiBaseUrl() : getClientApiBaseUrl();
  const response = await fetch(`${baseUrl}/health`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
    },
  });

  if (response.ok || response.status === 503) {
    return (await response.json()) as HealthResponse;
  }

  throw new Error(`Health API returned ${response.status} ${response.statusText}`);
}
