"use client"

import { useState } from "react"
import type { ManagedModel } from "./page"

type FormModel = { name: string; slug: string; handle: string; coverFile: string; bio: string; photoCount: number; videoCount: number; isPublished: boolean }
const emptyForm: FormModel = { name: "", slug: "", handle: "", coverFile: "", bio: "", photoCount: 0, videoCount: 0, isPublished: true }

function modelToForm(model: ManagedModel): FormModel {
  return {
    name: model.name,
    slug: model.slug,
    handle: model.handle,
    coverFile: model.cover_image.split("/").pop() || "",
    bio: model.bio,
    photoCount: model.media.filter((item) => item.type === "foto").length,
    videoCount: model.media.filter((item) => item.type === "video").length,
    isPublished: model.is_published,
  }
}

export default function ModelManager({ initialModels }: { initialModels: ManagedModel[] }) {
  const [models, setModels] = useState(initialModels)
  const [editing, setEditing] = useState<number | null>(null)
  const [form, setForm] = useState<FormModel>(emptyForm)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  function update<K extends keyof FormModel>(key: K, value: FormModel[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError("")
    try {
      if (form.photoCount < 1) {
        throw new Error("Informe pelo menos uma foto para a capa do perfil.")
      }
      if (form.photoCount + form.videoCount > 300) {
        throw new Error("O limite é de 300 arquivos por modelo.")
      }
      const photos = Array.from({ length: form.photoCount }, (_, index) => `/images/${form.slug}/f${index + 1}.webp`).join("\n")
      const videos = Array.from({ length: form.videoCount }, (_, index) => `/media/${form.slug}/v${index + 1}.mp4`).join("\n")
      const response = await fetch(editing ? `/api/admin/modelos/${editing}` : "/api/admin/modelos", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          coverImage: `/images/${form.slug}/${form.coverFile.trim() || "f1.webp"}`,
          photos,
          videos,
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Não foi possível salvar.")
      window.location.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar.")
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: number) {
    if (!window.confirm("Excluir este cadastro? Os arquivos em public não serão apagados.")) return
    const response = await fetch(`/api/admin/modelos?id=${id}`, { method: "DELETE" })
    const result = await response.json()
    if (!response.ok) return setError(result.error || "Não foi possível excluir.")
    setModels((current) => current.filter((model) => model.id !== id))
  }

  const inputClass = "mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
  return (
    <div
      className="mt-7 grid lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]"
      style={{ columnGap: 32, rowGap: 32 }}
    >
      <section aria-labelledby="models-list-title" className="flex flex-col" style={{ gap: 12 }}>
        <div className="mb-1 flex items-center justify-between gap-3">
          <h2 id="models-list-title" className="text-lg font-semibold">Todas as modelos</h2>
          <span className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs text-[var(--muted-foreground)]">
            {models.length} {models.length === 1 ? "cadastrada" : "cadastradas"}
          </span>
        </div>
        {models.map((model) => (
          <article key={model.id} className="flex items-center gap-4 rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={model.cover_image} alt={`Capa de ${model.name}`} className="h-16 w-14 rounded-md object-cover" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{model.name}</p>
              <p className="truncate text-xs text-[var(--muted-foreground)]">/{model.slug}, {model.photo_count} fotos, {model.video_count} vídeos, {model.is_published ? "publicada" : "oculta"}</p>
            </div>
            <button className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm transition hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--ring)]" onClick={() => { setEditing(model.id); setForm(modelToForm(model)); setError("") }}>Editar</button>
            <button className="rounded-md border border-[var(--border)] px-3 py-1.5 text-sm text-red-600 transition hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--ring)]" onClick={() => void remove(model.id)}>Excluir</button>
          </article>
        ))}
        {!models.length && <p className="rounded-xl border border-dashed p-8 text-center text-sm text-[var(--muted-foreground)]">Nenhuma modelo cadastrada.</p>}
      </section>

      <form onSubmit={save} className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{editing ? "Editar modelo" : "Nova modelo"}</h2>
          {editing && <button type="button" className="text-xs text-purple-500" onClick={() => { setEditing(null); setForm(emptyForm) }}>Cancelar edição</button>}
        </div>
        <label className="block text-sm">Nome<input required maxLength={120} className={inputClass} value={form.name} onChange={(e) => update("name", e.target.value)} /></label>
        <label className="block text-sm">Slug da página<input required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="nome-da-modelo" className={inputClass} value={form.slug} onChange={(e) => update("slug", e.target.value.toLowerCase())} /></label>
        <label className="block text-sm">Usuário / identificador<input maxLength={120} className={inputClass} value={form.handle} onChange={(e) => update("handle", e.target.value)} /></label>
        <label className="block text-sm">Capa personalizada (opcional)<span className="mt-1 flex min-w-0 items-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--background)] focus-within:outline-2 focus-within:outline-[var(--ring)]"><span className="shrink-0 border-r border-[var(--border)] bg-[var(--muted)] px-3 py-2 text-xs text-[var(--muted-foreground)]">/images/{form.slug || "slug"}/</span><input aria-label="Arquivo da capa" placeholder="f1.webp" className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm outline-none" value={form.coverFile} onChange={(e) => update("coverFile", e.target.value.replace(/[\\/]/g, ""))} /></span><span className="mt-1 block text-xs text-[var(--muted-foreground)]">A rota acompanha o slug. Escolha apenas o arquivo; vazio usa f1.webp.</span></label>
        <label className="block text-sm">Descrição<textarea maxLength={1000} rows={2} className={inputClass} value={form.bio} onChange={(e) => update("bio", e.target.value)} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">Quantidade de fotos<input type="number" min={1} max={300} step={1} className={inputClass} value={form.photoCount} onChange={(e) => update("photoCount", Math.max(0, Number(e.target.value) || 0))} /><span className="mt-1 block text-xs text-[var(--muted-foreground)]">f1.webp até f{Math.max(1, form.photoCount)}.webp</span></label>
          <label className="block text-sm">Quantidade de vídeos<input type="number" min={0} max={300} step={1} className={inputClass} value={form.videoCount} onChange={(e) => update("videoCount", Math.max(0, Number(e.target.value) || 0))} /><span className="mt-1 block text-xs text-[var(--muted-foreground)]">{form.videoCount ? `v1.mp4 até v${form.videoCount}.mp4` : "Sem vídeos"}</span></label>
        </div>
        <p className="text-xs text-[var(--muted-foreground)]">Fotos: /images/{form.slug || "slug"}/f1.webp · Vídeos: /media/{form.slug || "slug"}/v1.mp4</p>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isPublished} onChange={(e) => update("isPublished", e.target.checked)} /> Publicada na plataforma</label>
        {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
        <button disabled={saving} className="w-full rounded-lg bg-purple-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-purple-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:opacity-60">{saving ? "Salvando…" : editing ? "Salvar alterações" : "Cadastrar modelo"}</button>
      </form>
    </div>
  )
}
