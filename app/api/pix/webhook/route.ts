import { createHmac, timingSafeEqual } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { execute } from "@/lib/db"

type CaktoOrder = {
  id?: string
  status?: string
  amount?: number | string | null
  customer?: { name?: string | null; email?: string | null }
}
type CaktoWebhook = { event?: string; data?: CaktoOrder | CaktoOrder[] }

function isValidSignature(rawBody: string, timestamp: string, signatureHeader: string, secret: string) {
  const timestampNumber = Number(timestamp)
  if (!Number.isFinite(timestampNumber) || Math.abs(Date.now() / 1000 - timestampNumber) > 300) return false
  const expected = `v1=${createHmac("sha256", secret).update(`${timestamp}.`).update(rawBody).digest("hex")}`
  return signatureHeader.split(",").some((entry) => {
    const signature = entry.trim()
    const received = Buffer.from(signature)
    const computed = Buffer.from(expected)
    return received.length === computed.length && timingSafeEqual(received, computed)
  })
}

export async function POST(request: NextRequest) {
  const secret = process.env.CAKTO_WEBHOOK_SECRET
  if (!secret) return NextResponse.json({ error: "Webhook Cakto não configurado." }, { status: 500 })

  const rawBody = await request.text()
  const timestamp = request.headers.get("x-cakto-timestamp") || ""
  const signature = request.headers.get("x-cakto-signature") || ""
  if (!isValidSignature(rawBody, timestamp, signature, secret)) {
    return NextResponse.json({ error: "Assinatura do webhook inválida." }, { status: 401 })
  }

  try {
    const body = JSON.parse(rawBody) as CaktoWebhook
    if (body.event !== "purchase_approved") return NextResponse.json({ received: true })

    const orders = Array.isArray(body.data) ? body.data : body.data ? [body.data] : []
    for (const order of orders) {
      if (order.status !== "paid" || !order.id) continue
      const email = order.customer?.email?.trim().toLowerCase() || null
      const name = order.customer?.name?.trim() || null
      const amount = Number(order.amount)
      const amountCents = Number.isFinite(amount) ? Math.round(amount * 100) : null
      if (email) {
        await execute(
          `INSERT INTO customers (email, name, transaction_id, status, amount_cents)
           VALUES ($1, $2, $3, 'paid', $4)
           ON CONFLICT (transaction_id) DO UPDATE SET
             email = EXCLUDED.email, name = EXCLUDED.name, status = 'paid',
             amount_cents = COALESCE(EXCLUDED.amount_cents, customers.amount_cents),
             created_at = CURRENT_TIMESTAMP`,
          [email, name, order.id, amountCents]
        )
      } else {
        const updated = await execute(
          `UPDATE customers SET status = 'paid',
             amount_cents = COALESCE($1, amount_cents), created_at = CURRENT_TIMESTAMP
           WHERE transaction_id = $2`,
          [amountCents, order.id]
        )
        if (!updated) throw new Error(`Pedido pago sem e-mail ou registro pendente: ${order.id}`)
      }
    }
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error("Erro ao processar webhook Cakto:", error)
    return NextResponse.json({ error: "Erro ao processar webhook." }, { status: 500 })
  }
}
