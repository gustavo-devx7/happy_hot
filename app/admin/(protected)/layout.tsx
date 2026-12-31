import { redirect } from "next/navigation"
import { getAdminSession } from "@/lib/admin-session"
import { ui } from "@/app/admin/fonts"

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getAdminSession()

  if (!session) {
    redirect("/admin/login")
  }

  return (
    <div className={ui.variable} style={{ fontFamily: "var(--font-ui), system-ui, sans-serif" }}>
      {children}
    </div>
  )
}
