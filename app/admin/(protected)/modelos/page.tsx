import Link from "next/link"
import { query } from "@/lib/db"
import { ensureModelProfilesTable } from "@/lib/model-profiles"
import ModelManager from "./model-manager"

export const dynamic = "force-dynamic"

export type ManagedModel = {
  id: number
  name: string
  slug: string
  handle: string
  cover_image: string
  photo_count: number
  video_count: number
  bio: string
  media: { type: "foto" | "video"; src: string; title: string }[]
  is_published: boolean
}

export default async function AdminModelsPage() {
  await ensureModelProfilesTable()
  const models = await query<ManagedModel>(`SELECT id, name, slug, handle, cover_image, photo_count, video_count, bio, media, is_published FROM model_profiles ORDER BY created_at DESC`)
  return (
    <main className="min-h-screen bg-[var(--background)] px-4 py-8 text-[var(--foreground)] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm font-medium text-[var(--accent-foreground)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[var(--ring)]">← Voltar ao painel</Link>
        <h1 className="mt-5 text-3xl font-semibold">Modelos</h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">Cadastre perfis e informe os caminhos dos arquivos que já estão na pasta public.</p>
        <ModelManager initialModels={models} />
      </div>
    </main>
  )
}
