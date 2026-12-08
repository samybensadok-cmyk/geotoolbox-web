import { authorizationServerMetadata, jsonMetadata } from "@/lib/oauth-metadata"

export const dynamic = "force-static"

export function GET() {
  return jsonMetadata(authorizationServerMetadata)
}
