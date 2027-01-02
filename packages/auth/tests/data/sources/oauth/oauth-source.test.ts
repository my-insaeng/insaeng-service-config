import {
  decodeJwt,
  exportJWK,
  generateKeyPair,
  jwtVerify,
  type CryptoKey,
  type JWK,
} from "jose";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  ClientCredentialsOauthSource,
  TokenRequestError,
  type OauthSource,
} from "../../../../src/data/sources/oauth/oauth-source.js";

const tokenEndpoint = "https://auth.insaeng.test/oauth/token";
const clientId = "insaeng-orders";
const resource = "https://payments.insaeng.test";

let privateKey: JWK;
let publicKey: CryptoKey;

beforeAll(async () => {
  const pair = await generateKeyPair("EdDSA", {
    crv: "Ed25519",
    extractable: true,
  });
  privateKey = { ...(await exportJWK(pair.privateKey)), kid: "orders-1" };
  publicKey = pair.publicKey;
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-04T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function tokenResponse(accessToken: string, expiresIn = 300): Response {
  return jsonResponse({
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: expiresIn,
  });
}

function fakeFetch(...responses: Response[]) {
  const fetch = vi.fn<typeof globalThis.fetch>();
  for (const response of responses) {
    fetch.mockResolvedValueOnce(response);
  }
  return fetch;
}

function client(fetch: typeof globalThis.fetch): OauthSource {
  return new ClientCredentialsOauthSource({
    tokenEndpoint,
    clientId,
    privateKey,
    resource,
    fetch,
  });
}

function sentForm(fetch: ReturnType<typeof fakeFetch>, call = 0) {
  const [url, init] = fetch.mock.calls[call] ?? [];
  expect(url).toBe(tokenEndpoint);
  expect(init?.method).toBe("POST");
  expect(init?.body).toBeInstanceOf(URLSearchParams);
  return init?.body as URLSearchParams;
}

describe("ClientCredentialsOauthSource", () => {
  it("posts a signed client assertion and returns the access token", async () => {
    const fetch = fakeFetch(tokenResponse("token-1"));

    await expect(client(fetch).getToken()).resolves.toBe("token-1");

    const form = sentForm(fetch);
    expect([...form.keys()].sort()).toEqual([
      "client_assertion",
      "client_assertion_type",
      "client_id",
      "grant_type",
      "scope",
    ]);
    expect(form.get("grant_type")).toBe("client_credentials");
    expect(form.get("client_assertion_type")).toBe(
      "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
    );
    expect(form.get("client_id")).toBe(resource);
    expect(form.get("scope")).toBe("roles");

    const { payload, protectedHeader } = await jwtVerify(
      form.get("client_assertion") ?? "",
      publicKey,
      { issuer: clientId, subject: clientId, audience: tokenEndpoint },
    );
    expect(protectedHeader).toEqual({ alg: "EdDSA", kid: "orders-1" });
    const now = Math.floor(Date.now() / 1000);
    expect(payload.iat).toBe(now);
    expect(payload.exp).toBe(now + 60);
    expect(payload.jti).toEqual(expect.any(String));
  });

  it("reuses the cached token until 30 seconds before it expires", async () => {
    const fetch = fakeFetch(tokenResponse("token-1"), tokenResponse("token-2"));
    const credentials = client(fetch);

    await expect(credentials.getToken()).resolves.toBe("token-1");
    vi.setSystemTime(Date.now() + 269_000);
    await expect(credentials.getToken()).resolves.toBe("token-1");
    expect(fetch).toHaveBeenCalledTimes(1);

    vi.setSystemTime(Date.now() + 1_000);
    await expect(credentials.getToken()).resolves.toBe("token-2");
    expect(fetch).toHaveBeenCalledTimes(2);

    const [first, second] = [0, 1].map(
      (call) =>
        decodeJwt(sentForm(fetch, call).get("client_assertion") ?? "").jti,
    );
    expect(first).not.toBe(second);
  });

  it("shares one in-flight request between concurrent callers", async () => {
    const fetch = fakeFetch(tokenResponse("token-1"));
    const credentials = client(fetch);

    await expect(
      Promise.all([credentials.getToken(), credentials.getToken()]),
    ).resolves.toEqual(["token-1", "token-1"]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("throws the OAuth error of a failed request and retries on the next call", async () => {
    const fetch = fakeFetch(
      jsonResponse({ error: "invalid_client" }, 401),
      tokenResponse("token-1"),
    );
    const credentials = client(fetch);

    const failure = credentials.getToken();
    await expect(failure).rejects.toBeInstanceOf(TokenRequestError);
    await expect(failure).rejects.toMatchObject({
      status: 401,
      error: "invalid_client",
      message: "Token request failed with status 401: invalid_client",
    });
    await expect(credentials.getToken()).resolves.toBe("token-1");
  });

  it("throws on a failed request without a JSON body", async () => {
    const fetch = fakeFetch(new Response("Bad gateway", { status: 502 }));

    await expect(client(fetch).getToken()).rejects.toMatchObject({
      status: 502,
      error: undefined,
      message: "Token request failed with status 502",
    });
  });

  it.each([
    ["a non-object body", "token"],
    ["a missing access token", { expires_in: 300 }],
    ["an empty access token", { access_token: "", expires_in: 300 }],
    ["a missing expiry", { access_token: "token-1" }],
    ["a non-positive expiry", { access_token: "token-1", expires_in: 0 }],
  ])("rejects a response with %s", async (_, body) => {
    const fetch = fakeFetch(jsonResponse(body));

    await expect(client(fetch).getToken()).rejects.toBeInstanceOf(TypeError);
  });

  it("requires the private key to have a kid", () => {
    const withoutKid: JWK = { ...privateKey };
    delete withoutKid.kid;

    expect(
      () =>
        new ClientCredentialsOauthSource({
          tokenEndpoint,
          clientId,
          privateKey: withoutKid,
          resource,
        }),
    ).toThrow(TypeError);
  });
});
