import { randomUUID } from "node:crypto"

const API_BASE = "https://api.cakto.com.br/public_api"
const API_TIMEOUT_MS = 12_000

type CaktoTokenResponse = { access_token?: string; expires_in?: number; scope?: string; error?: string; detail?: string; message?: string }
type CaktoResponse = {
  id?: string
  status?: string
  detail?: string
  error?: string
  pix?: { qrCode?: string; qrcode?: string; copyPaste?: string; expirationDate?: string }
  checkoutUrl?: string
}

let cachedToken: { value: string; expiresAt: number; scope?: string } | null = null

export function getCaktoOfferId(amount: number, product: "content" | "whatsapp" = "content") {
  const cents = Math.round(amount * 100)
  const allowedAmounts = new Set([1990, 2990, 3490, 6990])
  if (!allowedAmounts.has(cents)) return null
  return process.env[`CAKTO_OFFER_${product.toUpperCase()}_${cents}`] || process.env[`CAKTO_OFFER_${cents}`] || null
}

export async function getCaktoAccessToken() {
  const clientId = process.env.CAKTO_CLIENT_ID
  const clientSecret = process.env.CAKTO_CLIENT_SECRET
  if (!clientId || !clientSecret) throw new Error("Configure CAKTO_CLIENT_ID e CAKTO_CLIENT_SECRET.")

  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value

  const response = await fetch(`${API_BASE}/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret }),
    cache: "no-store",
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  })
  const data = (await response.json().catch(() => ({}))) as CaktoTokenResponse
  if (!response.ok || !data.access_token) {
    console.error("Erro de autenticação da API Cakto:", response.status, data)
    throw new Error(data.detail || data.message || data.error || `A Cakto recusou a autenticação (HTTP ${response.status}).`)
  }
  console.info("Escopos concedidos pela Cakto:", data.scope || "não informados")
  cachedToken = { value: data.access_token, expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000, scope: data.scope }
  return data.access_token
}

export async function createCaktoPayment(payload: Record<string, unknown>) {
  const token = await getCaktoAccessToken()
  const grantedScopes = cachedToken?.scope?.split(/\s+/) ?? []
  const missingScopes = ["write", "payments"].filter((scope) => !grantedScopes.includes(scope))
  if (cachedToken?.scope && missingScopes.length > 0) {
    throw new Error(`A chave da Cakto não possui os escopos necessários: ${missingScopes.join(", ")}.`)
  }

  const response = await fetch(`${API_BASE}/payments/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": randomUUID(),
    },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(API_TIMEOUT_MS),
  })
  const data = (await response.json().catch(() => ({}))) as CaktoResponse
  if (!response.ok) {
    console.error("Erro da API Cakto:", response.status, data)
    throw new Error(data.detail || data.error || "A Cakto não conseguiu criar o pagamento.")
  }
  return data
}
