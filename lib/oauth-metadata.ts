/**
 * OAuth 2.1 discovery documents for the hosted MCP endpoint (RFC 9728 protected
 * resource metadata + RFC 8414 authorization server metadata). Static JSON served
 * from the edge so discovery never waits on the app origin. The authorization and
 * token endpoints themselves live on the app origin under /api/oauth/*.
 */
const ORIGIN = "https://geotoolbox.ai"

export const MCP_RESOURCE = `${ORIGIN}/api/mcp`

export const protectedResourceMetadata = {
  resource: MCP_RESOURCE,
  authorization_servers: [ORIGIN],
  scopes_supported: ["read", "offline_access"],
  bearer_methods_supported: ["header"],
  resource_name: "GEO Toolbox",
  resource_documentation: `${ORIGIN}/features/mcp-connector`,
} as const

export const authorizationServerMetadata = {
  issuer: ORIGIN,
  authorization_endpoint: `${ORIGIN}/api/oauth/authorize`,
  token_endpoint: `${ORIGIN}/api/oauth/token`,
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"],
  token_endpoint_auth_methods_supported: ["none"],
  client_id_metadata_document_supported: true,
  // RFC 9207: the backend returns "iss" (= issuer above, sign for sign) on every authorization response.
  authorization_response_iss_parameter_supported: true,
  scopes_supported: ["read", "offline_access"],
  service_documentation: `${ORIGIN}/features/mcp-connector`,
} as const

export function jsonMetadata(body: object): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  })
}
