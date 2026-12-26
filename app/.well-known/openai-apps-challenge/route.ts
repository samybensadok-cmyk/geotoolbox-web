// Domain verification for the ChatGPT plugin directory: the exact token as plain text, nothing else.
export const dynamic = "force-static"

export function GET() {
  return new Response("QBaAMdZQZ8ssVz_PQQyfG-s0ujZs9feMbS99wQayvd0", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}
