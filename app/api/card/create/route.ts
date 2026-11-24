import { NextRequest, NextResponse } from "next/server"
import { execute } from "@/lib/db"
import { createCaktoPayment, getCaktoOfferId } from "@/lib/cakto"

type CardRequest = {
  name?: unknown
  email?: unknown
  phone?: unknown
  docNumber?: unknown
  amount?: unknown
  product?: unknown
  cardToken?: unknown
  installments?: unknown
  threeDSecure?: unknown
  antifraudReference?: unknown
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CardRequest
    const name = typeof body.name === "string" ? body.name.trim() : ""
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
    const phone = typeof body.phone === "string" ? body.phone.replace(/\D/g, "") : ""
    const docNumber = typeof body.docNumber === "string" ? body.docNumber.replace(/\D/g, "") : ""
    const amount = Number(body.amount)
    const product = body.product === "whatsapp" ? "whatsapp" : "content"
    const offerId = getCaktoOfferId(amount, product)
    const cardToken = typeof body.cardToken === "string" ? body.cardToken : ""
    const antifraudReference = typeof body.antifraudReference === "string" ? body.antifraudReference : ""
    const installments = Number(body.installments)
    const threeDSecure = body.threeDSecure

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length > 255 || email.length > 255) {
      return NextResponse.json({ error: "Informe um nome e e-mail válidos." }, { status: 400 })
    }
    if (!offerId) return NextResponse.json({ error: "Oferta Cakto nao configurada para este plano." }, { status: 500 })
    if (phone.length < 10 || phone.length > 13 || docNumber.length !== 11) {
      return NextResponse.json({ error: "Informe um celular e CPF validos." }, { status: 400 })
    }
    if (!cardToken || cardToken.length > 2048) return NextResponse.json({ error: "Token do cartão inválido." }, { status: 400 })
    if (!antifraudReference) return NextResponse.json({ error: "Perfil antifraude nao concluido." }, { status: 400 })
    if (!Number.isInteger(installments) || installments < 1 || installments > 12) {
      return NextResponse.json({ error: "Número de parcelas inválido." }, { status: 400 })
    }
    if (!threeDSecure || typeof threeDSecure !== "object") {
      return NextResponse.json({ error: "A autenticação segura do cartão não foi concluída." }, { status: 400 })
    }

    const payment = await createCaktoPayment({
      paymentMethod: "threeDs",
      customer: { name, email, phone, docType: "cpf", docNumber },
      items: [{ offerId }],
      card: { token: cardToken },
      threeDSecure,
      installments,
      antifraud_profiling_attempt_reference: antifraudReference,
    })
    if (!payment.id) {
      console.error("Resposta Cakto sem id de cobrança:", payment)
      return NextResponse.json({ error: "Resposta inválida da Cakto ao cobrar o cartão." }, { status: 502 })
    }

    const status = payment.status === "paid" ? "paid" : "pending"
    await execute(
      `INSERT INTO customers (email, name, transaction_id, status, amount_cents)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (transaction_id) DO NOTHING`,
      [email, name, payment.id, status, Math.round(amount * 100)]
    )
    return NextResponse.json({ transactionId: payment.id, status, checkoutUrl: payment.checkoutUrl || "" })
  } catch (error) {
    console.error("Erro ao criar pagamento com cartão:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro interno ao cobrar o cartão." },
      { status: 502 }
    )
  }
}
