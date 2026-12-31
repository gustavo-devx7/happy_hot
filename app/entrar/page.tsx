import { redirect } from "next/navigation"
import { LoginForm } from "@/components/login-form"
import { getCustomerSession } from "@/lib/auth-session"
import { fontVars, ui } from "../styles/fonts"
import "../styles/tokens.css"
import styles from "./login-page.module.css"

export const dynamic = "force-dynamic"

export default async function EntrarPage() {
  const session = await getCustomerSession()
  if (session) redirect("/plataforma")

  return (
    <main className={`${styles.page} ${fontVars}`}>
      <section className={styles.card}>
        <div className={styles.intro}>
          <img className={styles.logo} src="/images/happy-hot-logo.svg" alt="Happy Hot" />
          <div className={styles.introCopy}>
            <h1 className={ui.className}>Entre com o e-mail da compra</h1>
            <p>Quando o Pix é confirmado, o acesso fica liberado para esse e-mail durante o período contratado.</p>
          </div>
          <p className={styles.accessNote}>Área exclusiva para clientes com pagamento aprovado.</p>
        </div>

        <div className={styles.formPanel}>
          <div className={styles.formContent}>
            <h2 className={ui.className}>Entrar</h2>
            <p>Use o mesmo e-mail informado no pagamento.</p>
            <div className={styles.formCard}>
              <LoginForm />
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
