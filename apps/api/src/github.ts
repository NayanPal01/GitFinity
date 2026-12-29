import { createHash } from "node:crypto";
import { z } from "zod";

export interface Identity { id: number; login: string }

export interface GitHub {
  authorize(state: string, verifier: string): string;
  identify(code: string, verifier: string): Promise<Identity>;
}

type Credentials = { clientId: string; clientSecret: string; port: number };

export function github({ clientId, clientSecret, port }: Credentials, send = fetch): GitHub {
  const redirect = "http://127.0.0.1:" + port + "/api/v1/auth/github/callback";
  const params = { client_id: clientId, redirect_uri: redirect };
  return {
    authorize(state, verifier) {
      const query = new URLSearchParams({
        ...params, state, scope: "",
        code_challenge_method: "S256",
        code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      });
      return "https://github.com/login/oauth/authorize?" + query;
    },
    async identify(code, verifier) {
      const response = await send("https://github.com/login/oauth/access_token", {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(10000),
        headers: { Accept: "application/json" },
        body: new URLSearchParams({ ...params, client_secret: clientSecret, code, code_verifier: verifier }),
      });
      if (!response.ok) throw new Error("GitHub exchange failed");
      const token = z.object({ access_token: z.string().min(1) }).parse(await response.json());
      const user = await send("https://api.github.com/user", {
        redirect: "error", signal: AbortSignal.timeout(10000),
        headers: { Authorization: "Bearer " + token.access_token, Accept: "application/vnd.github+json", "User-Agent": "GitFinity" },
      });
      if (!user.ok) throw new Error("GitHub identity unavailable");
      return z.object({ id: z.number().int().positive(), login: z.string().min(1).max(100) }).parse(await user.json());
    },
  };
}
