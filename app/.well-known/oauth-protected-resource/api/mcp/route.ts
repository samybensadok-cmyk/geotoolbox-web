import { jsonMetadata, protectedResourceMetadata } from "@/lib/oauth-metadata"

export const dynamic = "force-static"

export function GET() {
  return jsonMetadata(protectedResourceMetadata)
}
