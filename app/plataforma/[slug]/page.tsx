import { notFound } from "next/navigation"
import { queryOne } from "@/lib/db"
import { ensureModelProfilesTable } from "@/lib/model-profiles"
import { modelMediaPath } from "@/lib/model-media-path"
import ModelGallery, { type ModelMedia } from "./model-gallery"

export const dynamic = "force-dynamic"

export default async function ModelPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  await ensureModelProfilesTable()
  const model = await queryOne<{ name: string; media: ModelMedia[] }>(
    `SELECT name, media FROM model_profiles WHERE slug = $1 AND is_published = TRUE`,
    [slug]
  )
  if (!model) notFound()
  const media = (model.media ?? []).map((item) => ({ ...item, src: modelMediaPath(item.src, slug) }))
  return <ModelGallery name={model.name} media={media} />
}
