import { errorFromBody, toApiError } from "./error";

/** The shape of shared.v1.UploadTokenResponse. */
export interface UploadGrant {
  authorization?: {
    type?: string;
    value?: string;
    method?: string;
    headers?: Record<string, string>;
  };
  file?: { key?: string; url?: string };
}

/**
 * Sends file to where grant says and returns its public URL. Only "url" grants work (local storage,
 * S3); a "token" grant (Qiniu) needs the vendor's form upload and is rejected.
 */
export async function uploadFile(grant: UploadGrant, file: Blob): Promise<string> {
  const { type, value, method, headers } = grant.authorization ?? {};
  if (type !== "url" || !value) {
    throw new Error(`Unsupported upload authorization type: ${type ?? "none"}`);
  }
  let response: Response;
  try {
    response = await fetch(value, { method: method ?? "PUT", headers, body: file });
  } catch (cause) {
    throw toApiError(cause);
  }
  if (!response.ok) {
    throw errorFromBody(response.status, await response.json().catch(() => null));
  }
  return grant.file?.url ?? "";
}
