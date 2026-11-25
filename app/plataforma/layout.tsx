import { redirect } from "next/navigation"
import { getCustomerSession } from "@/lib/auth-session"
import "../styles/tokens.css"

export default async function PlataformaLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getCustomerSession()

  if (!session) {
    redirect("/entrar")
  }

  return children
}
