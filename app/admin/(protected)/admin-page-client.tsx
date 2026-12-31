"use client"

import { useTheme } from "@/components/theme-provider"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Moon, Sun } from "lucide-react"
import { logoutAdmin } from "@/app/admin/actions"
import { AdminDashboard } from "@/app/admin/(protected)/admin-dashboard"
import type { AdminDashboardData } from "@/lib/admin-metrics"
import styles from "./admin-page-client.module.css"

// ─── ThemeToggle ──────────────────────────────────────────────────────────────

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])
  if (!mounted) return null

  const isDark = theme === "dark"

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      type="button"
      aria-label={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
      title={isDark ? "Ativar tema claro" : "Ativar tema escuro"}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted-foreground)] transition hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
    >
      {isDark ? <Sun aria-hidden="true" size={18} /> : <Moon aria-hidden="true" size={18} />}
    </button>
  )
}

// ─── AdminPageClient ──────────────────────────────────────────────────────────

export function AdminPageClient({
  dashboardData,
  loadError,
}: {
  dashboardData: AdminDashboardData
  loadError: string | null
}) {
  const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
  return (
    <main className="min-h-screen" style={{ background: "var(--background)" }}>
      <header className="border-b" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
        <div className={styles.headerInner}>
          <div className={styles.brandNav}>
            <img src="/images/happy-hot-logo.svg" alt="Happy Hot Admin" className="h-7 w-32 object-contain object-left" />
            <nav aria-label="Principal" className={styles.navigation}>
              <Link href="/admin" aria-current="page" className={`rounded-md px-3 py-1.5 font-medium ${focus}`} style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}>
                Painel
              </Link>
              <Link href="/admin/modelos" className={`rounded-md px-3 py-1.5 transition hover:bg-[var(--muted)] ${focus}`} style={{ color: "var(--muted-foreground)" }}>
                Modelos
              </Link>
            </nav>
          </div>
          <div className={styles.controls}>
            <ThemeToggle />
            <form action={logoutAdmin}>
              <button type="submit" className={`inline-flex h-9 items-center rounded-lg border border-[var(--border)] px-4 text-sm font-medium transition hover:bg-[var(--muted)] ${focus}`}>
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className={styles.content}>
        <div className={styles.contentStack}>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl" style={{ color: "var(--foreground)" }}>Painel</h1>
            <p className="mt-1 text-sm" style={{ color: "var(--muted-foreground)" }}>
              Receita, clientes e recorrência, agrupados por e-mail.
            </p>
          </div>

          {loadError && (
            <div role="alert" className="rounded-xl border p-5" style={{ background: "var(--muted)", borderColor: "var(--destructive-foreground)" }}>
              <h2 className="font-semibold" style={{ color: "var(--foreground)" }}>Não foi possível carregar os dados</h2>
              <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--muted-foreground)" }}>{loadError}</p>
            </div>
          )}

          <AdminDashboard data={dashboardData} />
        </div>
      </div>
    </main>
  )
}
