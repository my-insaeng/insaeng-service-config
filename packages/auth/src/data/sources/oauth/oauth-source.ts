import { importJWK, SignJWT, type JWK } from "jose";

export interface OauthSourceOptions {
  tokenEndpoint: string | URL;
  clientId: string;
  privateKey: JWK;
  resource: string;
  fetch?: typeof fetch;
}

export interface OauthSource {
  getToken(): Promise<string>;
}

export class TokenRequestError extends Error {
  readonly status: number;
  readonly error: string | undefined;

  constructor(status: number, error: string | undefined) {
    super(
      `Token request failed with status ${String(status)}` +
        (error === undefined ? "" : `: ${error}`),
    );
    this.name = "TokenRequestError";
    this.status = status;
    this.error = error;
  }
}

const ASSERTION_TYPE = "urn:ietf:params:oauth:client-assertion-type:jwt-bearer";
const ASSERTION_LIFETIME_SECONDS = 60;
const REFRESH_MARGIN_MS = 30_000;

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

function toCachedToken(body: unknown): CachedToken {
  if (!isRecord(body)) {
    throw new TypeError("Token response must be a JSON object");
  }
  const { access_token, expires_in } = body;
  if (typeof access_token !== "string" || access_token === "") {
    throw new TypeError('Token response "access_token" must be a string');
  }
  if (
    typeof expires_in !== "number" ||
    !Number.isFinite(expires_in) ||
    expires_in <= 0
  ) {
    throw new TypeError(
      'Token response "expires_in" must be a positive number',
    );
  }
  return {
    accessToken: access_token,
    expiresAt: Date.now() + expires_in * 1000,
  };
}

export function createOauthSource(options: OauthSourceOptions): OauthSource {
  const { clientId, privateKey, resource } = options;
  const tokenEndpoint = String(options.tokenEndpoint);
  const fetchToken = options.fetch ?? globalThis.fetch;
  const kid = privateKey.kid ?? "";
  if (kid === "") {
    throw new TypeError('Client private key must have a "kid"');
  }

  let key: ReturnType<typeof importJWK> | undefined;
  let cached: CachedToken | undefined;
  let pending: Promise<string> | undefined;

  async function signAssertion(): Promise<string> {
    key ??= importJWK(privateKey, "EdDSA");
    return new SignJWT()
      .setProtectedHeader({ alg: "EdDSA", kid })
      .setIssuer(clientId)
      .setSubject(clientId)
      .setAudience(tokenEndpoint)
      .setJti(crypto.randomUUID())
      .setIssuedAt()
      .setExpirationTime(`${String(ASSERTION_LIFETIME_SECONDS)}s`)
      .sign(await key);
  }

  async function requestToken(): Promise<string> {
    const response = await fetchToken(tokenEndpoint, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_assertion_type: ASSERTION_TYPE,
        client_assertion: await signAssertion(),
        resource,
      }),
    });
    const body = await readJson(response);
    if (!response.ok) {
      const error =
        isRecord(body) && typeof body.error === "string"
          ? body.error
          : undefined;
      throw new TokenRequestError(response.status, error);
    }
    cached = toCachedToken(body);
    return cached.accessToken;
  }

  return {
    getToken() {
      if (
        cached !== undefined &&
        cached.expiresAt - Date.now() > REFRESH_MARGIN_MS
      ) {
        return Promise.resolve(cached.accessToken);
      }
      pending ??= requestToken().finally(() => {
        pending = undefined;
      });
      return pending;
    },
  };
}
