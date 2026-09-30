export async function readJsonResponse<T>(response: Response): Promise<T> {
  const path = response.url ? new URL(response.url).pathname : "request";
  const providerError = response.headers.get("x-vercel-error");
  const requestId = response.headers.get("x-vercel-id");
  const context = [`HTTP ${response.status}`, path, providerError, requestId ? `request ${requestId}` : null].filter(Boolean).join("; ");
  const text = await response.text();
  let body: unknown;
  try { body = JSON.parse(text); }
  catch {
    throw new Error(`Server returned ${text.trim() ? "a non-JSON response" : "an empty response"} (${context}). Check the server runtime logs.`);
  }
  if (!response.ok) {
    const message = body && typeof body === "object" && "error" in body && typeof body.error === "string"
      ? body.error
      : "Request failed";
    throw new Error(`${message} (${context})`);
  }
  return body as T;
}
