"use client"

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from "react"
import LazyVideo from "@/components/lazy-video"
import CaktoCardForm from "@/components/cakto-card-form"
import SvgIcone from "@/components/svg-icone"
import { banks } from "react-bancos"
import { formatBrazilianPhone, formatCpf, getCaktoFingerprint, isValidCpf, normalizeBrazilianPhone } from "@/lib/cakto-client"
import "./conteudo.css"

type Post = {
    video: string
    style: {
        scale: string
        objectPosition: string
    }
}

const posts: Post[] = [
    { video: "/media/a1.mp4", style: { scale: "1", objectPosition: "50% 80%" } },
    { video: "/media/a2.mp4", style: { scale: "1", objectPosition: "50% 50%" } }
];




export default function PrivacyPage() {
    const [bioExpanded, setBioExpanded] = useState(false)
    const [popupActive, setPopupActive] = useState(false)
    const [promotionsOpen, setPromotionsOpen] = useState(true)
    const promoDate = useMemo(() => {
        const today = new Date()
        const dd = String(today.getDate()).padStart(2, "0")
        const mm = String(today.getMonth() + 1).padStart(2, "0")
        const yyyy = today.getFullYear()
        return `${dd}/${mm}/${yyyy}`
    }, [])

    // FAQ state
    const [openFaq, setOpenFaq] = useState<number | null>(null)

    // PIX Modal states
    const [pixModalOpen, setPixModalOpen] = useState(false)
    const [pixStep, setPixStep] = useState<"form" | "loading" | "bank" | "pix" | "success" | "card-pending" | "error">("form")
    const [paymentMethod, setPaymentMethod] = useState<"pix" | "card">("pix")
    const [bankSearch, setBankSearch] = useState("")
    const [pixCopied, setPixCopied] = useState(false)
    const [showPixQr, setShowPixQr] = useState(true)
    const [pixPlanLabel, setPixPlanLabel] = useState("")
    const [pixAmount, setPixAmount] = useState(0)
    const [pixFormName, setPixFormName] = useState("")
    const [pixFormEmail, setPixFormEmail] = useState("")
    const [pixFormPhone, setPixFormPhone] = useState("")
    const [pixFormCpf, setPixFormCpf] = useState("")
    const [pixFormNameError, setPixFormNameError] = useState("")
    const [pixFormEmailError, setPixFormEmailError] = useState("")
    const [pixFormPhoneError, setPixFormPhoneError] = useState("")
    const [pixFormCpfError, setPixFormCpfError] = useState("")
    const [pixCode, setPixCode] = useState("")
    const [pixQrUrl, setPixQrUrl] = useState("")
    const [pixTransactionId, setPixTransactionId] = useState("")
    const [pixTimer, setPixTimer] = useState("15:00")
    const [pixErrorMsg, setPixErrorMsg] = useState("")
    const pixCountdownRef = useRef<number | null>(null)

    useEffect(() => {
        const timer = setTimeout(() => {
            if (window.innerWidth <= 768) {
                setPopupActive(true)
            }
        }, 20000)

        return () => clearTimeout(timer)
    }, [])

    const abrirPixDireto = (planLabel: string, amount: number) => {
        setPaymentMethod("pix")
        setPixPlanLabel(planLabel)
        setPixAmount(amount)
        setPixFormName("")
        setPixFormEmail("")
        setPixFormPhone("")
        setPixFormCpf("")
        setPixFormNameError("")
        setPixFormEmailError("")
        setPixFormPhoneError("")
        setPixFormCpfError("")
        setPixStep("form")
        setPixModalOpen(true)
    }

    const confirmarDadosEGerarPix = () => {
        let ok = true
        setPixFormNameError("")
        setPixFormEmailError("")
        setPixFormPhoneError("")
        setPixFormCpfError("")

        if (!pixFormName || pixFormName.length < 3 || pixFormName.length > 100) {
            setPixFormNameError("Informe seu nome completo.")
            ok = false
        }

        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!pixFormEmail || !emailRe.test(pixFormEmail) || pixFormEmail.length > 255) {
            setPixFormEmailError("Informe um e-mail válido.")
            ok = false
        }

        if (!normalizeBrazilianPhone(pixFormPhone)) {
            setPixFormPhoneError("Informe um celular válido com DDD.")
            ok = false
        }

        if (!isValidCpf(pixFormCpf)) {
            setPixFormCpfError("Informe um CPF válido.")
            ok = false
        }

        if (!ok) return

        setPixStep("loading")
        setPixErrorMsg("")

        fetch("/api/pix/create", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                name: pixFormName.trim(),
                email: pixFormEmail.trim(),
                phone: pixFormPhone,
                cpf: pixFormCpf,
                fingerprint: getCaktoFingerprint(),
                amount: pixAmount,
                product: "content",
            }),
        })
            .then(async (response) => {
                const data = await response.json()

                if (!response.ok) {
                    throw new Error(data.error || "Erro ao gerar PIX")
                }

                if (!data.copyPaste || (!data.qrCode && !data.qrCodeBase64)) {
                    throw new Error("Resposta inválida do gateway PIX")
                }

                setPixCode(data.copyPaste)
                setPixTransactionId(data.transactionId || "")
                setPixQrUrl(
                    data.qrCodeBase64
                        ? data.qrCodeBase64.startsWith("data:")
                            ? data.qrCodeBase64
                            : `data:image/png;base64,${data.qrCodeBase64}`
                        : data.qrCode
                )
                setPixStep("bank")

                const parsedExpiration = data.expirationDate
                    ? new Date(data.expirationDate.replace(" ", "T")).getTime()
                    : Number.NaN
                const expirationTime = Number.isFinite(parsedExpiration) && parsedExpiration > Date.now()
                    ? parsedExpiration
                    : Date.now() + 15 * 60 * 1000
                const updateCountdown = () => {
                    const remaining = Math.max(0, Math.ceil((expirationTime - Date.now()) / 1000))
                    const m = Math.floor(remaining / 60)
                    const s = remaining % 60
                    setPixTimer(`${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`)
                    if (remaining <= 0 && pixCountdownRef.current) {
                        window.clearInterval(pixCountdownRef.current)
                        pixCountdownRef.current = null
                    }
                }
                updateCountdown()
                pixCountdownRef.current = window.setInterval(updateCountdown, 1000)
            })
            .catch((error) => {
                setPixErrorMsg(error instanceof Error ? error.message : "Erro ao gerar PIX")
                setPixStep("error")
            })
    }

    const copiarPix = () => {
        if (!navigator.clipboard?.writeText) {
            setPixCopied(false)
            return
        }
        navigator.clipboard.writeText(pixCode).then(() => setPixCopied(true)).catch(() => setPixCopied(false))
    }

    const bancos = ["Nubank", "Banco Inter", "Itaú", "Bradesco", "Banco do Brasil", "Santander", "Caixa Econômica Federal", "C6 Bank", "Mercado Pago", "PicPay", "BTG Pactual", "Banco PAN", "Next", "Neon", "Will Bank", "Sicredi", "Sicoob", "Banrisul", "Banco Original", "PagBank", "Outros bancos"]
    const bancosIcones: Record<string, { nome: string; cor: string }> = {
        "Nubank": { nome: "nubank", cor: "#820AD1" },
        "Banco Inter": { nome: "inter", cor: "#FF7A00" },
        "Itaú": { nome: "itau", cor: "#003399" },
        "Bradesco": { nome: "bradesco", cor: "#CC092F" },
        "Banco do Brasil": { nome: "bancodobrasil", cor: "#003DA5" },
        "Santander": { nome: "santander", cor: "#EC0000" },
        "Caixa Econômica Federal": { nome: "caixa", cor: "#0066B3" },
        "C6 Bank": { nome: "c6bank", cor: "#171717" },
        "Mercado Pago": { nome: "mercadopago", cor: "#009EE3" },
        "PicPay": { nome: "picpay", cor: "#21C25E" },
        "BTG Pactual": { nome: "btgpactual", cor: "#002D4B" },
        "Banco PAN": { nome: "pan", cor: "#005CA9" },
        "Next": { nome: "next", cor: "#111111" },
        "Neon": { nome: "neon", cor: "#00AEEF" },
        "Will Bank": { nome: "willbank", cor: "#6C1AFF" },
        "Sicredi": { nome: "sicredi", cor: "#00A859" },
        "Sicoob": { nome: "sicoob", cor: "#00843D" },
        "Banrisul": { nome: "banrisul", cor: "#00549A" },
        "Banco Original": { nome: "original", cor: "#00A859" },
        "PagBank": { nome: "pagbank", cor: "#00A859" },
        "Outros bancos": { nome: "banco", cor: "#6A1B9A" },
    }
    const bancosFiltrados = bancos.filter((banco) => banco.toLowerCase().includes(bankSearch.trim().toLowerCase()))

    const selecionarBanco = (banco: string) => {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(pixCode).then(() => setPixCopied(true)).catch(() => setPixCopied(false))
        } else {
            setPixCopied(false)
        }
        setPixStep("pix")
        const appPackages: Record<string, string> = {
            "Nubank": "com.nu.production", "Banco Inter": "br.com.intermedium", "Itaú": "com.itau",
            "Bradesco": "com.bradesco", "Banco do Brasil": "br.com.bb.android", "Santander": "br.com.santander.app",
            "Caixa Econômica Federal": "br.gov.caixa", "C6 Bank": "com.c6bank.app", "Mercado Pago": "com.mercadopago.wallet",
            "PicPay": "com.picpay", "BTG Pactual": "com.btgpactual.digital", "Banco PAN": "br.com.bancopan",
            "Next": "com.br.next", "Neon": "com.neon", "Will Bank": "br.com.willbank", "Sicredi": "br.com.sicredi",
            "Sicoob": "br.com.sicoobnet", "Banrisul": "br.com.banrisul", "Banco Original": "br.com.original",
            "PagBank": "br.com.uol.ps"
        }
        const packageName = appPackages[banco]
        if (packageName && /Android/i.test(navigator.userAgent)) {
            window.location.href = `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${packageName};end`
        }
    }

    useEffect(() => {
        if (!pixTransactionId || (pixStep !== "pix" && pixStep !== "card-pending")) return

        const checkStatus = async () => {
            try {
                const response = await fetch(`/api/pix/status/${pixTransactionId}`)
                const data = await response.json()

                if (response.ok && data.isPaid) {
                    setPixStep("success")
                    window.clearInterval(interval)
                }
            } catch (error) {
                console.error("Erro ao verificar status do PIX:", error)
            }
        }

        const interval = window.setInterval(checkStatus, 5000)
        checkStatus()

        return () => {
            window.clearInterval(interval)
        }
    }, [pixTransactionId, pixStep])

    const fecharPixModal = () => {
        setPixModalOpen(false)
        setPixStep("form")
        setPixCode("")
        setPixQrUrl("")
        setPixTransactionId("")
        setPixTimer("15:00")
        setPixErrorMsg("")

        if (pixCountdownRef.current) {
            window.clearInterval(pixCountdownRef.current)
            pixCountdownRef.current = null
        }
    }

    const faqItems = [
        { q: "É sigiloso? Vai aparecer na fatura?", a: "Sim, é sigiloso. Cobrança discreta, sem nomes chamativos. Seus dados ficam criptografados." },
        { q: "Quando tenho acesso depois do pagamento?", a: "Imediato. Pagamento aprovado = liberação em até 10s e e-mail contendo o login de acesso." },
        { q: "Posso cancelar quando quiser? A assinatura renova?", a: "Sim. Você pode cancelar a renovação automática pela área do assinante a qualquer momento." },
        { q: "Tem reembolso?", a: "Sim. Reembolso de 7 dias sem burocracia. Se não curtir, devolvemos 100%." },
        { q: "Como funciona o \"contato no whatsapp\"?", a: "Basta clicar no ícone do whatsapp e começar a conversar." },
        { q: "Posso pedir conteúdo personalizado?", a: "Sim! Solicitações podem ser feitas no chat do produtor, com o conteúdo desejado." },
    ]

    return (
        <div className="privacy-container">
            {/* Header */}
            <header>
                <nav className="nav">
                    <div className="top-bar">
                        <div className="top-bar-content">
                            <div className="promo-badge">
                                ESSA PROMOÇÃƒO É VÃLIDA ATÉ {promoDate}
                            </div>
                        </div>
                    </div>

                    <div className="nav-container">
                        <div className="logo-wrapper">
                            <img src="/images/happy-hot-logo.svg" alt="Happy Hot" className="logo-svg" />
                        </div>
                    </div>
                </nav>
            </header>

            {/* Main Content */}
            <main className="main-content">
                <div className="container">
                    <div className="content-wrapper">
                        {/* Cover Section */}
                        <div className="cover-section">
                            <div className="cover-image">
                                <img src="/images/banner.jpg" alt="imagem banner" className="banner" />
                                <div className="cover-stats">
                                    <span>ðŸ“· 354</span>
                                    <span>ðŸŽ¥ 148</span>
                                    <span>â¤ï¸ 20.2K</span>
                                </div>
                            </div>

                            {/* Profile Info */}
                            <div className="profile-info">
                                <div className="avatar">
                                    <img src="/images/perfilModelo.jpg" alt="foto da modelo" />
                                </div>
                                <div className="profile-text">
                                    <div className="profile-name">
                                        Mel Santos
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="18" height="18">
                                            <path fill="#4d0461" d="M190.6 71.4C203 47.9 227.7 32 256 32s53 15.9 65.4 39.4c3.6 6.8 11.5 10.1 18.8 7.8c25.4-7.8 54.1-1.6 74.1 18.4s26.2 48.7 18.4 74.1c-2.3 7.3 1 15.2 7.8 18.8C464.1 203 480 227.7 480 256s-15.9 53-39.4 65.4c-6.8 3.6-10.1 11.5-7.8 18.8c7.8 25.4 1.6 54.1-18.4 74.1s-48.7 26.2-74.1 18.4c-7.3-2.3-15.2 1-18.8 7.8C309 464.1 284.3 480 256 480s-53-15.9-65.4-39.4c-3.6-6.8-11.5-10.1-18.8-7.8c-25.4 7.8-54.1 1.6-74.1-18.4s-26.2-48.7-18.4-74.1c2.3-7.3-1-15.2-7.8-18.8C47.9 309 32 284.3 32 256s15.9-53 39.4-65.4c6.8-3.6 10.1-11.5 7.8-18.8c-7.8-25.4-1.6-54.1 18.4-74.1s48.7-26.2 74.1-18.4c7.3 2.3 15.2-1 18.8-7.8zM363.3 203.3c6.2-6.2 6.2-16.4 0-22.6s-16.4-6.2-22.6 0L224 297.4l-52.7-52.7c-6.2-6.2-16.4-6.2-22.6 0s-6.2 16.4 0 22.6l64 64c6.2 6.2 16.4 6.2 22.6 0l128-128z" />
                                        </svg>
                                    </div>
                                    <div className="profile-handle">@melsantos</div>
                                </div>
                            </div>
                        </div>

                        {/* Profile Bio */}
                        <div className="bio-section">
                            <div className="bio-container">
                                <p className={`bio-text ${bioExpanded ? 'expanded' : ''}`}>
                                    ðŸ”¥ Mel Santos â€“ Vazamento Exclusivo no Privacy ðŸ”¥{"\n"}
                                    Conteúdo premium liberado por um valor MUITO abaixo do habitual.{"\n"}
                                    Corpo escultural entregue sem filtros:{"\n"}
                                    ðŸ’¦ Boquetes profundos e molhados que vão até o limite{"\n"}
                                    ðŸ‘ Sentadas intensas, reboladas que hipnotizam{"\n"}
                                    ðŸ”ž Gemidos reais, orgasmos sem cortes, close-ups explícitos{"\n"}
                                    Material que era restrito aos assinantes mais fiéisâ€¦ agora acessível por tempo limitado e por um preço que não vai se repetir.{"\n"}
                                    Não perca a chance de ver a Vivi se entregando de verdade.{"\n"}
                                    ðŸ‘‰ Entre agora e garanta o seu antes que volte ao valor original.{"\n"}
                                    ðŸ˜ˆ Quantidade limitada â€¢ Acesso imediato â€¢ 100% sem censura
                                </p>
                                <button onClick={() => setBioExpanded(!bioExpanded)} className="bio-toggle">
                                    {bioExpanded ? 'Mostrar menos' : 'Mostrar mais'}
                                </button>
                            </div>

                            {/* Pricing Panel */}
                            <div className="pricing-panel">
                                <h3 className="pricing-title">Assinaturas</h3>
                                <div className="pricing-badges">
                                    <span className="badge-fire">VEJA TUDO AGORA ðŸ”¥</span>
                                    <span className="badge-promo">Promocional</span>
                                </div>

                                <button onClick={() => abrirPixDireto('+ Vendido', 19.90)} className="btn-primary">
                                    <span className="btn-label">+ Vendido</span>
                                    <span className="btn-price">R$ 19,90 â†’</span>
                                </button>

                                <div className="offer-badge">NÃƒO PERCA ESSA OFERTA!</div>

                                <div className="payment-info">
                                    <span>ðŸ”’ Pagamento 100% seguro</span>
                                    <span>â€¢</span>
                                    <span>âš¡ Acesso imediato</span>
                                </div>

                                {/* Promotions */}
                                <div className="promotions-section">
                                    <div onClick={() => setPromotionsOpen(!promotionsOpen)} className="promotions-header">
                                        <h4>Promoções</h4>
                                        <span className={`arrow ${promotionsOpen ? 'open' : ''}`}>âŒ„</span>
                                    </div>

                                    {promotionsOpen && (
                                        <>
                                            <button onClick={() => abrirPixDireto('Popular', 29.90)} className="btn-secondary popular">
                                                <span className="btn-secondary-left">
                                                    ðŸ‘‘ <span>Popular</span>
                                                    <span className="badge-popular">Mais popular ðŸ”¥</span>
                                                </span>
                                                <span className="btn-secondary-price">R$ 29,90</span>
                                            </button>

                                            <button onClick={() => abrirPixDireto('Max', 34.90)} className="btn-secondary">
                                                <span className="btn-secondary-left">
                                                    <span>Max</span>
                                                    <span className="badge-offer">Melhor oferta</span>
                                                </span>
                                                <span className="btn-secondary-price">R$ 34,90</span>
                                            </button>

                                            <button onClick={() => abrirPixDireto('Exclusivo', 69.90)} className="btn-secondary">
                                                <span className="btn-secondary-left">
                                                    <span>Exclusivo</span>
                                                    <span className="badge-exclusive">Exclusivo</span>
                                                </span>
                                                <span className="btn-secondary-price">R$ 69,90</span>
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* Content Toggle */}
                            <div className="content-toggle">
                                <button className="toggle-btn"><span className="toggle-count">502</span> Posts</button>
                                <span className="toggle-dot">â€¢</span>
                                <button className="toggle-btn active"><span className="toggle-count">148</span> Videos</button>
                                <span className="toggle-dot">â€¢</span>
                                <button className="toggle-btn"><span className="toggle-count">354</span> Fotos</button>
                            </div>

                            {/* Feed Gallery */}
                            <section className="feed-gallery"
                                onClick={() => abrirPixDireto('+ Vendido', 19.90)} >
                                <div className="feed-grid">
                                    {posts.map((post, i) => (
                                        <article key={i} className="feed-card">
                                            <header className="feed-card-header">
                                                <div className="feed-avatar">
                                                    <img src="/images/perfilModelo.jpg" alt="foto da modelo" className="fotoModelo" loading="lazy" decoding="async" />
                                                </div>
                                                <div className="feed-user-info">
                                                    <div className="feed-username">Mel Santos</div>
                                                    <div className="feed-handle">@melsantos</div>
                                                </div>
                                            </header>
                                            <div className="feed-media">
                                                <LazyVideo
                                                    src={post.video}
                                                    eager
                                                    className="feed-video blurred"
                                                    wrapperStyle={{ position: "absolute", inset: 0 }}
                                                    style={{
                                                        width: "100%",
                                                        height: "100%",
                                                        transform: `scale(${(post.style as any)?.scale ?? 1})`,
                                                        objectPosition: (post.style as any)?.objectPosition ?? "50% 50%",
                                                        objectFit: "cover",
                                                    }}
                                                    playsInline
                                                    muted
                                                    loop
                                                    autoPlay
                                                />

                                                <div className="feed-lock">ðŸ”’</div>
                                                <div className="feed-stats">
                                                    <span>â¤ï¸ {67.4 + i * 10}K</span>
                                                    <span>ðŸ’¬ {1.9 + i * 0.5}K</span>
                                                </div>
                                            </div>
                                            <footer className="feed-card-footer">
                                                <span>ðŸ¤</span>
                                                <span>ðŸ’¬</span>
                                                <span>ðŸ”–</span>
                                            </footer>
                                        </article>
                                    ))}
                                </div>
                            </section>
                            <a href="/whatsapp" className="whatsapp-contact-button">
                                <svg aria-hidden="true" viewBox="0 0 32 32" width="24" height="24" fill="currentColor">
                                    <path d="M16.02 3C8.86 3 3.04 8.8 3.04 15.94c0 2.28.6 4.5 1.74 6.47L3 29l6.77-1.77a13 13 0 0 0 6.24 1.58h.01C23.18 28.81 29 23 29 15.86 29 12.4 27.65 9.15 25.2 6.7A12.9 12.9 0 0 0 16.02 3Zm0 23.62h-.01c-1.9 0-3.77-.51-5.4-1.48l-.39-.23-4.02 1.05 1.07-3.91-.25-.4a10.76 10.76 0 0 1-1.65-5.71c0-5.89 4.8-10.68 10.7-10.68 2.85 0 5.54 1.11 7.56 3.13a10.6 10.6 0 0 1 3.13 7.55c0 5.89-4.8 10.68-10.74 10.68Zm5.87-8c-.32-.16-1.9-.94-2.19-1.05-.3-.1-.51-.16-.73.16-.21.32-.84 1.05-1.03 1.27-.19.21-.38.24-.7.08-.32-.16-1.35-.5-2.57-1.59-.95-.84-1.59-1.88-1.78-2.2-.19-.32-.02-.49.14-.65.14-.14.32-.38.48-.57.16-.19.21-.32.32-.54.1-.21.05-.4-.03-.56-.08-.16-.73-1.75-1-2.39-.27-.62-.53-.54-.73-.55h-.62c-.21 0-.56.08-.86.4-.3.32-1.13 1.1-1.13 2.69s1.16 3.12 1.32 3.34c.16.21 2.28 3.48 5.52 4.88.77.33 1.37.53 1.83.68.77.24 1.47.21 2.02.13.62-.09 1.9-.78 2.17-1.53.27-.75.27-1.4.19-1.53-.08-.14-.3-.22-.62-.38Z" />
                                </svg>
                                <span>Converse no WhatsApp</span>
                            </a>
                        </div>
                    </div>
                </div>

                {/* FAQ Section */}
                <div className="faq-section">
                    <div className="faq-container">
                        <div className="faq-content">
                            <h2 className="faq-title">Perguntas Frequentes</h2>
                            <div className="faq-list">
                                {faqItems.map((item, index) => (
                                    <div key={index} className="faq-item">
                                        <button onClick={() => setOpenFaq(openFaq === index ? null : index)} className="faq-question">
                                            <span className="faq-icon">
                                                <span className="faq-icon-h" />
                                                <span className={`faq-icon-v ${openFaq === index ? 'hidden' : ''}`} />
                                            </span>
                                            {item.q}
                                        </button>
                                        <div className={`faq-answer ${openFaq === index ? 'open' : ''}`}>
                                            {item.a}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer CTA */}
                <div className="footer-cta">
                    <button onClick={() => abrirPixDireto('+ Vendido', 19.90)} className="btn-primary">
                        <span className="btn-label">Veja tudo por apenas</span>
                        <span className="btn-price">R$ 19,90 â†’</span>
                    </button>
                </div>

                {/* Footer Links */}
                <p className="footer-links">
                    <a href="#">Termos de Uso</a>
                    <span>â€¢</span>
                    <a href="#">Política de Privacidade</a>
                </p>
            </main>

            {/* Popup Overlay (Mobile) */}
            {popupActive && (
                <div onClick={(e) => e.target === e.currentTarget && setPopupActive(false)} className="popup-overlay">
                    <div className="popup-content">
                        <button onClick={() => setPopupActive(false)} className="popup-close">âœ•</button>
                        <div className="popup-cover">
                            <div className="cover-image">
                                <img src="/images/banner.jpg" alt="imagem banner" className="banner" loading="lazy" decoding="async" />
                            </div>
                            <div className="popup-profile">
                                <div className="popup-avatar">
                                    <img src="/images/perfilModelo.jpg" alt="foto modelo" loading="lazy" decoding="async" />
                                </div>
                                <div className="popup-user">
                                    <div className="popup-name">
                                        Mel Santos
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="18" height="18">
                                            <path fill="#4d0461" d="M190.6 71.4C203 47.9 227.7 32 256 32s53 15.9 65.4 39.4c3.6 6.8 11.5 10.1 18.8 7.8c25.4-7.8 54.1-1.6 74.1 18.4s26.2 48.7 18.4 74.1c-2.3 7.3 1 15.2 7.8 18.8C464.1 203 480 227.7 480 256s-15.9 53-39.4 65.4c-6.8 3.6-10.1 11.5-7.8 18.8c7.8 25.4 1.6 54.1-18.4 74.1s-48.7 26.2-74.1 18.4c-7.3-2.3-15.2 1-18.8 7.8C309 464.1 284.3 480 256 480s-53-15.9-65.4-39.4c-3.6-6.8-11.5-10.1-18.8-7.8c-25.4 7.8-54.1 1.6-74.1-18.4s-26.2-48.7-18.4-74.1c2.3-7.3-1-15.2-7.8-18.8C47.9 309 32 284.3 32 256s15.9-53 39.4-65.4c6.8-3.6 10.1-11.5 7.8-18.8c-7.8-25.4-1.6-54.1 18.4-74.1s48.7-26.2 74.1-18.4c7.3 2.3 15.2-1 18.8-7.8zM363.3 203.3c6.2-6.2 6.2-16.4 0-22.6s-16.4-6.2-22.6 0L224 297.4l-52.7-52.7c-6.2-6.2-16.4-6.2-22.6 0s-6.2 16.4 0 22.6l64 64c6.2 6.2 16.4 6.2 22.6 0l128-128z" />
                                        </svg>
                                    </div>
                                    <div className="popup-handle">@melsantos</div>
                                </div>
                            </div>
                            <div className="popup-stats">
                                <span>ðŸ“· 354</span>
                                <span>ðŸŽ¥ 148</span>
                                <span>â¤ï¸ 20.2K</span>
                            </div>
                        </div>

                        <div className="popup-body">
                            <div className="popup-inner">
                                <h2 className="popup-title">ASSINE AGORA E OBTENHA ESTES BENEFÃCIOS</h2>
                            </div>

                            <div className="popup-inner">
                                {[
                                    'Acesso a todos conteúdos exclusivos',
                                    'Chat ao vivo com a Mel Santos',
                                    'Video chamada com a Mel Santos',
                                    'E muito mais...',
                                ].map((item, index) => (
                                    <div key={index} className="popup-benefit">
                                        <span className="popup-check">âœ“</span>
                                        <span>{item}</span>
                                    </div>
                                ))}

                                <div className="popup-surprise">
                                    <h3>Presente surpresa para os +50 primeiros assinantes!</h3>
                                </div>

                                <button
                                    onClick={() => {
                                        setPopupActive(false)
                                        abrirPixDireto('+ Vendido', 19.90)
                                    }}
                                    className="popup-cta"
                                >
                                    <span>Assine agora</span>
                                    <span>por R$ 19,90</span>
                                </button>

                                <div className="popup-security">
                                    <div className="popup-security-item">
                                        <span>ðŸ”’</span>
                                        <span>Pagamento 100% Seguro</span>
                                    </div>
                                    <div className="popup-security-item">
                                        <span>ðŸ›¡ï¸</span>
                                        <span>Dados Protegidos</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )
            }

            {/* PIX Modal */}
            {
                pixModalOpen && (
                    <div onClick={(e) => e.target === e.currentTarget && fecharPixModal()} className="pix-overlay">
                        <div className="pix-modal">
                            <div className="cover-image">
                                <img src="/images/banner.jpg" alt="imagem banner" className="banner" loading="lazy" decoding="async" />
                            </div>
                            <div className="pix-header">
                                <div>
                                    <div className="pix-header-label">Pagamento via Pix</div>
                                    <div className="pix-header-amount">{pixPlanLabel} â€“ R$ {pixAmount.toFixed(2).replace('.', ',')}</div>
                                </div>
                                <button onClick={fecharPixModal} className="pix-close">âœ•</button>
                            </div>

                            {pixStep === "form" && (
                                <div className="pix-form">
                                    <p className="pix-form-desc">Escolha como deseja pagar e confirme seus dados.</p>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
                                        <button type="button" onClick={() => setPaymentMethod("pix")} className="pix-submit" style={{ opacity: paymentMethod === "pix" ? 1 : 0.55 }}>Pix</button>
                                        <button type="button" onClick={() => setPaymentMethod("card")} className="pix-submit" style={{ opacity: paymentMethod === "card" ? 1 : 0.55 }}>Cartão</button>
                                    </div>
                                    <p className="pix-form-desc">Confirme seus dados para gerar o PIX ðŸ”’</p>
                                    <div className="pix-field">
                                        <label>Nome completo</label>
                                        <input
                                            type="text"
                                            placeholder="Seu nome completo"
                                            maxLength={100}
                                            value={pixFormName}
                                            onChange={(e) => setPixFormName(e.target.value)}
                                            className={pixFormNameError ? 'error' : ''}
                                        />
                                        {pixFormNameError && <span className="pix-error">{pixFormNameError}</span>}
                                    </div>
                                    <div className="pix-field">
                                        <label>E-mail</label>
                                        <input
                                            type="email"
                                            placeholder="seu@email.com"
                                            maxLength={255}
                                            value={pixFormEmail}
                                            onChange={(e) => setPixFormEmail(e.target.value)}
                                            className={pixFormEmailError ? 'error' : ''}
                                        />
                                        {pixFormEmailError && <span className="pix-error">{pixFormEmailError}</span>}
                                    </div>
                                    {paymentMethod === "pix" && <>
                                        <div className="pix-field">
                                            <label>Celular com DDD</label>
                                            <input type="tel" autoComplete="tel" inputMode="tel" placeholder="(11) 99999-9999" maxLength={15} value={pixFormPhone} onChange={(e) => setPixFormPhone(formatBrazilianPhone(e.target.value))} className={pixFormPhoneError ? 'error' : ''} />
                                            {pixFormPhoneError && <span className="pix-error">{pixFormPhoneError}</span>}
                                        </div>
                                        <div className="pix-field">
                                            <label>CPF</label>
                                            <input type="text" autoComplete="off" inputMode="numeric" placeholder="000.000.000-00" maxLength={14} value={pixFormCpf} onChange={(e) => setPixFormCpf(formatCpf(e.target.value))} className={pixFormCpfError ? 'error' : ''} />
                                            {pixFormCpfError && <span className="pix-error">{pixFormCpfError}</span>}
                                        </div>
                                    </>}
                                    {paymentMethod === "pix" ? (<button onClick={confirmarDadosEGerarPix} className="pix-submit">Gerar PIX</button>) : pixFormName.trim().length >= 3 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pixFormEmail.trim()) ? (<CaktoCardForm name={pixFormName.trim()} email={pixFormEmail.trim()} amount={pixAmount} product="content" onSuccess={(transactionId, paid) => { setPixTransactionId(transactionId); setPixStep(paid ? "success" : "card-pending") }} />) : <p className="pix-disclaimer">Informe seu nome e e-mail para continuar com o cartão.</p>}
                                    <p className="pix-disclaimer">ðŸ”’ Dados usados apenas para emissão do pagamento</p>
                                </div>
                            )}

                            {pixStep === "card-pending" && (<div className="pix-waiting" style={{ padding: 28, textAlign: "center" }}><div className="pix-blink" /><span>Pagamento enviado. Aguardando a confirmação da Cakto...</span></div>)}

                            {pixStep === "loading" && (
                                <div className="pix-loading">
                                    <div className="pix-spinner" />
                                    <p className="pix-loading-title">Gerando seu PIX...</p>
                                    <p className="pix-loading-sub">Aguarde um instante</p>
                                </div>
                            )}

                            {pixStep === "bank" && (
                                <div className="pix-bank-select">
                                    <h3>Qual banco você prefere utilizar?</h3>
                                    <p>Escolha seu banco. Vamos preparar o Pix para você copiar.</p>
                                    <div className="pix-bank-search"><span aria-hidden="true">âŒ•</span><input aria-label="Pesquisar banco" placeholder="Pesquisar banco" value={bankSearch} onChange={(e) => setBankSearch(e.target.value)} /></div>
                                    <div className="pix-bank-list" role="list" aria-label="Bancos disponíveis">
        {bancosFiltrados.map((banco) => { const icone = bancosIcones[banco]; const Icon = banks.find(({ slug }) => slug === icone.nome)?.Icon; return <button type="button" key={banco} className="pix-bank-option" onClick={() => selecionarBanco(banco)}><span className="pix-bank-icon">{Icon ? <Icon size={32} radius={8} className="pix-bank-svg" title={banco} /> : <SvgIcone nome={icone.nome} cor="#ffffff" tamanho={32} className="pix-bank-svg" />}</span><span>{banco.trim()}</span><span className="pix-bank-arrow">â€º</span></button> })}
                                        {bancosFiltrados.length === 0 && <p className="pix-bank-empty">Nenhum banco encontrado.</p>}
                                    </div>
                                    <button type="button" className="pix-bank-skip" onClick={() => selecionarBanco("Outros bancos")}>Continuar sem escolher</button>
                                </div>
                            )}

                            {pixStep === "pix" && (
                                <div className="pix-content">
                                    <button type="button" onClick={copiarPix} className="pix-copy pix-copy-again">{pixCopied ? "Copiar código novamente" : "Copiar código Pix"}</button>
                                    <button type="button" className="pix-bank-skip" onClick={() => setShowPixQr(!showPixQr)}>{showPixQr ? "Ocultar QR Code" : "Mostrar QR Code"}</button>
                                    {showPixQr && <><p className="pix-scan-label">Escaneie o QR Code para pagar</p><div className="pix-qr-wrapper"><img src={pixQrUrl} alt="QR Code PIX" className="pix-qr" /></div></>}
                                    <div className="pix-code-box">
                                        <span className="pix-code">{pixCode}</span>
                                        <button onClick={copiarPix} className="pix-copy">ðŸ“‹ Copiar</button>
                                    </div>
                                    <div className="pix-waiting">
                                        <div className="pix-blink" />
                                        <span>Aguardando pagamento...</span>
                                    </div>
                                    <button type="button" className="pix-bank-skip" onClick={() => { setBankSearch(""); setPixStep("bank") }}>Escolher outro banco</button>
                                    <p className="pix-expiry">QR Code expira em <strong>{pixTimer}</strong></p>
                                </div>
                            )}

                            {pixStep === "success" && (
                                <div className="pix-success">
                                    <div className="pix-success-icon">ðŸŽ‰</div>
                                    <h3>Pagamento confirmado!</h3>
                                    <p>Seu acesso foi liberado. Verifique seu e-mail para o login.</p>
                                    <button onClick={fecharPixModal} className="pix-success-btn">Fechar</button>
                                </div>
                            )}

                            {pixStep === "error" && (
                                <div className="pix-error-state">
                                    <div className="pix-error-icon">âš ï¸</div>
                                    <p>{pixErrorMsg || 'Erro ao gerar PIX. Tente novamente.'}</p>
                                    <button onClick={fecharPixModal} className="pix-error-btn">Fechar</button>
                                </div>
                            )}
                        </div>
                    </div>
                )
            }
        </div >
    )
}
