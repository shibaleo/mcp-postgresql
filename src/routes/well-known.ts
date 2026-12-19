/**
 * .well-known endpoints for MCP OAuth discovery.
 *
 * 認可サーバーは Auth0（https://auth.shibaleo.uk/。Regulus の docs/056）。ここは保護されたリソースのメタデータ（RFC 9728）で
 * Auth0 を案内する。自作の認可サーバー（Clerk の上に作っていたもの）は 2026-11-17 に消した。
 *
 * **正規の口は apex の `/.well-known/oauth-protected-resource/api/v1/mcp`**（RFC 9728 §3.1）。
 * 宛先に path があるときは `/.well-known/` を **host と path の間**に挟む決まりで、`/api/v1/.well-known/...` ではない。
 * Claude は 401 の `resource_metadata` を辿るので、ここが 404 だと OAuth が始まらずログインできない（2026-12-19）。
 *
 * path 無し（`/oauth-protected-resource`）も残す。古いクライアントが宛先の path を付けずに引くため。
 */

import { Hono, type Context } from "hono";
import { getAppUrl } from "@/lib/app-url";
import { AUTH0_ISSUER } from "@/lib/auth0";
import { ALL_SCOPES } from "@/lib/scopes";

const corsAndCacheHeaders = {
  "Cache-Control": "public, max-age=3600",
  "Access-Control-Allow-Origin": "*",
};

/**
 * RFC 9728 Protected Resource Metadata. 認可サーバー（Auth0）と、/api/v1/mcp で受ける
 * トークンの形を MCP のクライアントに伝える。
 */
const protectedResource = (c: Context) => {
  const appUrl = getAppUrl(c.req.raw);
  return c.json(
    {
      resource: `${appUrl}/api/v1/mcp`,
      // 認可サーバーは Auth0（Regulus の docs/056）。issuer と一字一句同じ（末尾の / も）。
      authorization_servers: [AUTH0_ISSUER],
      scopes_supported: ALL_SCOPES,
      bearer_methods_supported: ["header"],
    },
    200,
    corsAndCacheHeaders,
  );
};

const app = new Hono()
  // 正規（宛先の path 付き）。apex に mount したときだけ RFC 9728 の形になる
  .get("/oauth-protected-resource/api/v1/mcp", protectedResource)
  // path 無し。宛先の path を付けずに引く古いクライアント向け
  .get("/oauth-protected-resource", protectedResource);

export default app;
