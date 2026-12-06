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

export class ClientCredentialsOauthSource implements OauthSource {
  private readonly tokenEndpoint: string;
  private readonly clientId: string;
  private readonly privateKey: JWK;
  private readonly kid: string;
  private readonly resource: string;
  private readonly fetchToken: typeof fetch;
  private key: ReturnType<typeof importJWK> | undefined;
  private cached: CachedToken | undefined;
  private pending: Promise<string> | undefined;

  constructor(options: OauthSourceOptions) {
    const kid = options.privateKey.kid ?? "";
    if (kid === "") {
      throw new TypeError('Client private key must have a "kid"');
    }
    this.tokenEndpoint = String(options.tokenEndpoint);
    this.clientId = options.clientId;
    this.privateKey = options.privateKey;
    this.kid = kid;
    this.resource = options.resource;
    this.fetchToken = options.fetch ?? globalThis.fetch;
  }

  getToken(): Promise<string> {
    if (
      this.cached !== undefined &&
      this.cached.expiresAt - Date.now() > REFRESH_MARGIN_MS
    ) {
      return Promise.resolve(this.cached.accessToken);
    }
    this.pending ??= this.requestToken().finally(() => {
      this.pending = undefined;
    });
    return this.pending;
  }

  private async signAssertion(): Promise<string> {
    this.key ??= importJWK(this.privateKey, "EdDSA");
    return new SignJWT()
      .setProtectedHeader({ alg: "EdDSA", kid: this.kid })
      .setIssuer(this.clientId)
      .setSubject(this.clientId)
      .setAudience(this.tokenEndpoint)
      .setJti(crypto.randomUUID())
      .setIssuedAt()
      .setExpirationTime(`${String(ASSERTION_LIFETIME_SECONDS)}s`)
      .sign(await this.key);
  }

  private async requestToken(): Promise<string> {
    const response = await this.fetchToken(this.tokenEndpoint, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_assertion_type: ASSERTION_TYPE,
        client_assertion: await this.signAssertion(),
        resource: this.resource,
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
    this.cached = toCachedToken(body);
    return this.cached.accessToken;
  }
}
