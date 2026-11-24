"use client"

import { useRef, useState, type FormEvent } from "react"
import Script from "next/script"

type Card = { holderName: string; cardNumber: string; cvv: string; expMonth: string; expYear: string }
type ThreeDSecureResult = {
  success: boolean
  error?: string
  cavv?: string
  eci?: string
  xid?: string
  referenceId?: string
  version?: string
  dataOnly?: boolean
}
type CaktoSdk = {
  createToken(card: Card): Promise<{ cardToken?: string }>
  authenticate3DS(input: Record<string, unknown>): Promise<ThreeDSecureResult>
  initAntifraud(): Promise<void>
  completeAntifraudProfile(): Promise<void>
  getAntifraudReference(): string
}
declare global { interface Window { Cakto?: { CaktoSDK: new (options: { client_id: string }) => CaktoSdk } } }

type Props = {
  name: string
  email: string
  amount: number
  product: "content" | "whatsapp"
  onSuccess: (transactionId: string, paid: boolean) => void
}

export default function CaktoCardForm({ name, email, amount, product, onSuccess }: Props) {
  const sdkRef = useRef<CaktoSdk | null>(null)
  const [holderName, setHolderName] = useState(name)
  const [cardNumber, setCardNumber] = useState("")
  const [cvv, setCvv] = useState("")
  const [expMonth, setExpMonth] = useState("")
  const [expYear, setExpYear] = useState("")
  const [installments, setInstallments] = useState(1)
  const [phone, setPhone] = useState("")
  const [cpf, setCpf] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  function initializeSdk() {
    const clientId = process.env.NEXT_PUBLIC_CAKTO_CLIENT_ID
    if (window.Cakto && clientId && !sdkRef.current) {
      sdkRef.current = new window.Cakto.CaktoSDK({ client_id: clientId })
      void sdkRef.current.initAntifraud().catch(() => {})
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setLoading(true)
    try {
      initializeSdk()
      const sdk = sdkRef.current
      if (!sdk) throw new Error("Não foi possível carregar o pagamento seguro. Atualize a página e tente novamente.")
      const card = {
        holderName: holderName.trim() || name,
        cardNumber: cardNumber.replace(/\D/g, ""),
        cvv: cvv.replace(/\D/g, ""),
        expMonth: expMonth.padStart(2, "0"),
        expYear,
      }
      const { cardToken } = await sdk.createToken(card)
      if (!cardToken) throw new Error("A Cakto não retornou o token do cartão.")
      const auth = await sdk.authenticate3DS({
        card,
        customer: { amount: Math.round(amount * 100), currency: "BRL", email, name, phone: phone.replace(/\D/g, ""), paymentMethod: "credit" },
      })
      if (!auth.success) throw new Error(auth.error || "Não foi possível autenticar o cartão com seu banco.")
      await sdk.completeAntifraudProfile()
      const antifraudReference = sdk.getAntifraudReference()
      if (!antifraudReference) throw new Error("A Cakto nao conseguiu validar o perfil antifraude. Tente novamente.")
      const response = await fetch("/api/card/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone.replace(/\D/g, ""),
          docNumber: cpf.replace(/\D/g, ""),
          amount,
          product,
          cardToken,
          installments,
          threeDSecure: {
            cavv: auth.cavv,
            eci: auth.eci,
            xid: auth.xid,
            referenceId: auth.referenceId,
            version: auth.version,
            dataOnly: auth.dataOnly ?? false,
          },
          antifraudReference,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Não foi possível processar o cartão.")
      if (!data.transactionId) throw new Error("A Cakto não confirmou a criação da cobrança.")
      onSuccess(data.transactionId, data.status === "paid")
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Erro ao processar o cartão.")
    } finally {
      setLoading(false)
    }
  }

  const inputStyle = { width: "100%", minHeight: 42, padding: "9px 11px", border: "1px solid #d8d3dc", borderRadius: 8, background: "#fff", color: "#241b27", font: "inherit" }
  return (
    <>
      <Script src="https://cakto-sdk.pages.dev/cakto-sdk.min.js" strategy="afterInteractive" onLoad={initializeSdk} />
      <form onSubmit={submit} style={{ display: "grid", gap: 12, padding: 16 }}>
        <label style={{ display: "grid", gap: 5, fontSize: 13 }}>Nome impresso no cartão
          <input autoComplete="cc-name" value={holderName} onChange={(e) => setHolderName(e.target.value)} required style={inputStyle} />
        </label>
        <label style={{ display: "grid", gap: 5, fontSize: 13 }}>Celular
          <input inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required style={inputStyle} />
        </label>
        <label style={{ display: "grid", gap: 5, fontSize: 13 }}>CPF
          <input inputMode="numeric" autoComplete="off" value={cpf} onChange={(e) => setCpf(e.target.value.replace(/\D/g, "").slice(0, 11))} minLength={11} maxLength={14} required style={inputStyle} />
        </label>
        <label style={{ display: "grid", gap: 5, fontSize: 13 }}>Número do cartão
          <input inputMode="numeric" autoComplete="cc-number" value={cardNumber} onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, "").slice(0, 19))} minLength={13} maxLength={19} required style={inputStyle} />
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          <label style={{ display: "grid", gap: 5, fontSize: 12 }}>Mês
            <input inputMode="numeric" autoComplete="cc-exp-month" placeholder="MM" value={expMonth} onChange={(e) => setExpMonth(e.target.value.replace(/\D/g, "").slice(0, 2))} minLength={1} maxLength={2} required style={inputStyle} />
          </label>
          <label style={{ display: "grid", gap: 5, fontSize: 12 }}>Ano
            <input inputMode="numeric" autoComplete="cc-exp-year" placeholder="AAAA" value={expYear} onChange={(e) => setExpYear(e.target.value.replace(/\D/g, "").slice(0, 4))} minLength={2} maxLength={4} required style={inputStyle} />
          </label>
          <label style={{ display: "grid", gap: 5, fontSize: 12 }}>CVV
            <input inputMode="numeric" autoComplete="cc-csc" value={cvv} onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))} minLength={3} maxLength={4} required style={inputStyle} />
          </label>
        </div>
        <label style={{ display: "grid", gap: 5, fontSize: 13 }}>Parcelas
          <select value={installments} onChange={(e) => setInstallments(Number(e.target.value))} style={inputStyle}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((value) => <option key={value} value={value}>{value}x</option>)}
          </select>
        </label>
        {error && <p role="alert" style={{ margin: 0, color: "#a52b35", fontSize: 13 }}>{error}</p>}
        <button type="submit" disabled={loading} className="pix-submit">{loading ? "Processando cartão..." : `Pagar R$ ${amount.toFixed(2).replace(".", ",")}`}</button>
        <small style={{ color: "#756d79", textAlign: "center" }}>Pagamento protegido pela Cakto. Os dados do cartão são tokenizados com segurança.</small>
      </form>
    </>
  )
}
