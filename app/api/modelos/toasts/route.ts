import { NextResponse } from "next/server"
import { query } from "@/lib/db"
import { ensureModelProfilesTable } from "@/lib/model-profiles"
import { modelMediaPath } from "@/lib/model-media-path"

export const dynamic = "force-dynamic"

type ModelToastRow = { id: number; name: string; slug: string; handle: string; cover_image: string }

export async function GET() {
  try {
    await ensureModelProfilesTable()
    const models = await query<ModelToastRow>(
      `SELECT id, name, slug, handle, cover_image
       FROM model_profiles
       WHERE is_published = TRUE
       ORDER BY created_at DESC`
    )

    return NextResponse.json(models.map((model) => ({
      id: model.id,
      identifier: model.handle.trim() || model.name,
      slug: model.slug,
      photo: modelMediaPath(model.cover_image, model.slug),
    })), { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("Não foi possível carregar as modelos para os avisos:", error)
    return NextResponse.json({ error: "Não foi possível carregar os avisos." }, { status: 500 })
  }
}
