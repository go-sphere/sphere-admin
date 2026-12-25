/** The claims sphere's jwtauth.RBACClaims puts in a token. */
export interface Claims {
  uid?: number;
  /** The username in an access token, the session key in a refresh token. */
  sub?: string;
  roles?: string[];
  exp?: number;
  iat?: number;
}

/**
 * Reads a JWT's payload without verifying it, so the result is for display only: the server decides
 * what a token may do. Throws on a malformed token.
 */
export function decodeJwt(token: string): Claims {
  const payload = token.split(".")[1];
  if (!payload) throw new Error("malformed token");
  const binary = atob(payload.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}
