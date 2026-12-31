import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const encodedCity = request.headers.get("x-vercel-ip-city")?.trim() ?? ""
  let city = ""

  if (encodedCity) {
    try {
      city = decodeURIComponent(encodedCity).slice(0, 100)
    } catch {
      city = encodedCity.slice(0, 100)
    }
  }

  return NextResponse.json({ city }, { headers: { "Cache-Control": "no-store" } })
}
