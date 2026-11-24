import { NextRequest, NextResponse } from "next/server"
import { execute } from "@/lib/db"
import { createCaktoPayment, getCaktoOfferId } from "@/lib/cakto"
import QRCode from "qrcode"

type CreatePixRequest = { name?: unknown; email?: unknown; amount?: unknown; product?: unknown }

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreatePixRequest
    const name = typeof body.name === "string" ? body.name.trim() : ""
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
    const amount = Number(body.amount)
    const product = body.product === "whatsapp" ? "whatsapp" : "content"
    const offerId = getCaktoOfferId(amount, product)

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length > 255 || email.length > 255) {
      return NextResponse.json({ error: "Informe um nome e e-mail válidos." }, { status: 400 })
    }
    if (!offerId) return NextResponse.json({ error: "Oferta Cakto não configurada para este plano." }, { status: 500 })

    const payment = await createCaktoPayment({
      paymentMethod: "pix",
      customer: { name, email },
      items: [{ offerId }],
      pixExpiresIn: 900,
    })
    const transactionId = payment.id
    const copyPaste = payment.pix?.qrCode || payment.pix?.qrcode || payment.pix?.copyPaste
    if (!transactionId || !copyPaste) {
      console.error("Resposta Cakto sem id ou código Pix:", payment)
      return NextResponse.json({ error: "Resposta inválida da Cakto ao gerar o Pix." }, { status: 502 })
    }
    const qrCodeBase64 = await QRCode.toDataURL(copyPaste, { width: 256, margin: 1 })

    await execute(
      `INSERT INTO customers (email, name, transaction_id, status, amount_cents)
       VALUES ($1, $2, $3, 'pending', $4)
       ON CONFLICT (transaction_id) DO NOTHING`,
      [email, name, transactionId, Math.round(amount * 100)]
    )

    return NextResponse.json({
      transactionId,
      qrCodeBase64,
      copyPaste,
      amount,
      checkoutUrl: payment.checkoutUrl || "",
    })
  } catch (error) {
    console.error("Erro ao criar pagamento Cakto:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro interno ao criar pagamento." },
      { status: 502 }
    )
  }
}
