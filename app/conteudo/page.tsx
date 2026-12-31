"use client"

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type TransitionEvent as ReactTransitionEvent, type WheelEvent as ReactWheelEvent } from "react"
import LazyVideo from "@/components/lazy-video"
import CaktoCardForm from "@/components/cakto-card-form"
import SvgIcone from "@/components/svg-icone"
import { banks } from "react-bancos"
import { formatBrazilianPhone, formatCpf, getCaktoFingerprint, isValidCpf, normalizeBrazilianPhone } from "@/lib/cakto-client"
import "./conteudo.css"
import "./pix-modal.css"
import "./activity-toasts.css"

type Post = {
    video: string
    description: string
    style: {
        scale: string
        objectPosition: string
    }
}

const posts: Post[] = [
    { video: "/media/a1.mp4", description: "Batendo sirica em chamada de vídeo com um cliente anônimo", style: { scale: "1", objectPosition: "50% 80%" } },
    { video: "/media/a2.mp4", description: "Dei gostoso pro meu vizinho casado", style: { scale: "1", objectPosition: "50% 50%" } }
];

const bannerImages = [1, 2, 3, 4, 5, 6].map((number) => `/images/banner${number}.webp`)
const popupImages = ["/images/popup1.webp", "/images/popup2.webp", "/images/popup3.webp"]

type ActivityModel = { id: number; identifier: string; slug: string; photo: string }
type ActivityNotice = ActivityModel & { message: string; key: number }

const activityMessages = [
    (identifier: string) => `${identifier} está a ${Math.floor(Math.random() * 15) + 1} km de você, venha ver`,
    (identifier: string) => `${identifier} está disponível agora, venha conversar`,
    (identifier: string) => `${identifier} está ao vivo, venha ver a live privada`,
    (identifier: string) => `${identifier} está gravando um áudio pra você, venha ouvir`,
    (identifier: string) => `${identifier} está a poucos km de você, venha conhecer!`,
    (identifier: string) => `${identifier} está online agora, venha conversar!`,
    (identifier: string) => `${identifier} quer chamar sua atenção, venha descobrir!`,
    (identifier: string) => `${identifier} está esperando sua mensagem!`,
    (identifier: string) => `${identifier} acabou de entrar, venha dar um oi!`,
    (identifier: string) => `${identifier} está ao vivo agora, venha assistir!`,
    (identifier: string) => `${identifier} preparou algo especial para você!`,
    (identifier: string) => `${identifier} quer conhecer você melhor, venha conversar!`,
    (identifier: string) => `${identifier} está disponível agora, não perca!`,
    (identifier: string) => `${identifier} deixou uma mensagem para você!`,
    (identifier: string) => `Tem alguém pertinho de você: ${identifier}!`,
    (identifier: string) => `${identifier} acabou de visitar seu perfil!`,
    (identifier: string) => `${identifier} está esperando você na sala privada!`,
    (identifier: string) => `${identifier} tem uma surpresa para você, venha conferir!`,
    (identifier: string) => `${identifier} quer bater um papo agora!`,
    (identifier: string) => `${identifier} acabou de publicar um vídeo, venha assistir!`,
    (identifier: string) => `${identifier} está gravando um áudio, venha ouvir!`,
    (identifier: string) => `${identifier} demonstrou interesse em você, descubra quem é!`,
    (identifier: string) => `${identifier} está disponível para uma conversa privada!`,
    (identifier: string) => `Você tem um novo motivo para entrar: ${identifier} está online!`,
]

function ActivityToasts({ disabled, onOpenPix }: { disabled: boolean; onOpenPix: () => void }) {
    const [notice, setNotice] = useState<ActivityNotice | null>(null)

    useEffect(() => {
        let nextTimer: number | null = null
        let hideTimer: number | null = null
        let cancelled = false

        const loadModels = async () => {
            try {
                const response = await fetch("/api/modelos/toasts", { cache: "no-store" })
                if (!response.ok) return
                const models = await response.json() as ActivityModel[]
                if (cancelled || models.length === 0) return

                const melSantos: ActivityModel = {
                    id: -1,
                    identifier: "Mel Santos",
                    slug: "",
                    photo: "/images/perfilModelo.jpg",
                }
                let modelDeck: ActivityModel[] = []
                let lastModelId: number | null = null
                let messageDeck: typeof activityMessages = []
                let lastMessage: typeof activityMessages[number] | null = null
                let firstToast = true
                const showNext = () => {
                    let model: ActivityModel | undefined
                    if (firstToast) {
                        model = melSantos
                        firstToast = false
                    }
                    if (!model) {
                        if (modelDeck.length === 0) {
                            modelDeck = [...models]
                            for (let index = modelDeck.length - 1; index > 0; index--) {
                                const swapIndex = Math.floor(Math.random() * (index + 1))
                                ;[modelDeck[index], modelDeck[swapIndex]] = [modelDeck[swapIndex], modelDeck[index]]
                            }
                            if (modelDeck.length > 1 && modelDeck[0].id === lastModelId) {
                                ;[modelDeck[0], modelDeck[1]] = [modelDeck[1], modelDeck[0]]
                            }
                        }
                        model = modelDeck.shift()!
                    }
                    lastModelId = model.id
                    if (messageDeck.length === 0) {
                        messageDeck = [...activityMessages]
                        for (let index = messageDeck.length - 1; index > 0; index--) {
                            const swapIndex = Math.floor(Math.random() * (index + 1))
                            ;[messageDeck[index], messageDeck[swapIndex]] = [messageDeck[swapIndex], messageDeck[index]]
                        }
                        if (messageDeck.length > 1 && messageDeck[0] === lastMessage) {
                            ;[messageDeck[0], messageDeck[1]] = [messageDeck[1], messageDeck[0]]
                        }
                    }
                    const nextMessage = messageDeck.shift()!
                    lastMessage = nextMessage
                    const message = nextMessage(model.identifier)

                    setNotice({ ...model, message, key: Date.now() })
                    hideTimer = window.setTimeout(() => setNotice(null), 4200)
                    nextTimer = window.setTimeout(showNext, 5400 + Math.random() * 1200)
                }

                nextTimer = window.setTimeout(showNext, 1500)
            } catch (error) {
                console.error("Não foi possível carregar os avisos das modelos:", error)
            }
        }

        void loadModels()
        return () => {
            cancelled = true
            if (nextTimer !== null) window.clearTimeout(nextTimer)
            if (hideTimer !== null) window.clearTimeout(hideTimer)
        }
    }, [])

    if (disabled || !notice) return null
    return <div key={notice.key} className="hh-activity-toast-stack">
        <div className="hh-activity-toast" role="status" aria-live="polite">
            <button type="button" className="hh-activity-toast-link" onClick={() => { setNotice(null); onOpenPix() }}>
                <img src={notice.photo} alt="" />
                <span><strong>{notice.identifier}</strong><small>{notice.message}</small></span>
            </button>
            <button type="button" className="hh-activity-toast-close" onClick={() => setNotice(null)} aria-label="Fechar aviso">×</button>
        </div>
        <div className="hh-activity-toast-progress" aria-hidden="true"><span /></div>
    </div>
}

function PopupCarousel() {
    const [activeImage, setActiveImage] = useState(0)
    const touchStartX = useRef<number | null>(null)
    const wheelDistance = useRef(0)
    const wheelLatched = useRef(false)
    const wheelResetTimer = useRef<number | null>(null)
    const showImage = (index: number) => setActiveImage((index + popupImages.length) % popupImages.length)
    const moveImage = (direction: number) => setActiveImage((current) => (current + direction + popupImages.length) % popupImages.length)
    const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
        const distance = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.shiftKey ? event.deltaY : 0
        if (!distance) return
        event.preventDefault()
        wheelDistance.current += distance
        if (!wheelLatched.current && Math.abs(wheelDistance.current) >= 45) {
            moveImage(wheelDistance.current > 0 ? 1 : -1)
            wheelLatched.current = true
        }
        if (wheelResetTimer.current !== null) window.clearTimeout(wheelResetTimer.current)
        wheelResetTimer.current = window.setTimeout(() => { wheelDistance.current = 0; wheelLatched.current = false }, 90)
    }

    useEffect(() => {
        const timer = window.setInterval(() => setActiveImage((current) => (current + 1) % popupImages.length), 4600)
        return () => window.clearInterval(timer)
    }, [])

    return (
        <div className="pix-cover-carousel" onWheel={handleWheel} role="group" aria-label="Fotos de prévia" onPointerDown={(event) => { touchStartX.current = event.clientX }} onPointerUp={(event) => { if (touchStartX.current !== null) { const difference = event.clientX - touchStartX.current; if (Math.abs(difference) > 38) moveImage(difference < 0 ? 1 : -1) } touchStartX.current = null }} onPointerCancel={() => { touchStartX.current = null }}>
            {popupImages.map((src, index) => <img key={src} className={`pix-cover-photo ${index === activeImage ? "is-active" : ""}`} src={src} alt="" aria-hidden="true" />)}
            <button className="pix-cover-nav is-previous" type="button" aria-label="Foto anterior" onClick={() => moveImage(-1)}>‹</button>
            <button className="pix-cover-nav is-next" type="button" aria-label="Próxima foto" onClick={() => moveImage(1)}>›</button>
            <div className="pix-cover-overlay"><span>HAPPY HOT <i /> ACESSO EXCLUSIVO</span><div className="pix-cover-dots">{popupImages.map((src, index) => <button key={src} type="button" aria-label={`Mostrar foto ${index + 1}`} aria-current={index === activeImage} onClick={() => showImage(index)} />)}</div></div>
        </div>
    )
}

function BannerCarousel({ city }: { city: string }) {
    const [carouselIndex, setCarouselIndex] = useState(bannerImages.length)
    const [dragOffset, setDragOffset] = useState(0)
    const [isDragging, setIsDragging] = useState(false)
    const [animateTrack, setAnimateTrack] = useState(true)
    const pointerStart = useRef<{ x: number; width: number; pointerId: number } | null>(null)
    const suppressClick = useRef(false)
    const wheelDistance = useRef(0)
    const wheelLatched = useRef(false)
    const wheelResetTimer = useRef<number | null>(null)
    const totalSlides = bannerImages.length * 3
    const activeDot = ((carouselIndex % bannerImages.length) + bannerImages.length) % bannerImages.length

    const finishTransition = (event: ReactTransitionEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget) return
        if (carouselIndex >= bannerImages.length * 2 || carouselIndex < bannerImages.length) {
            setAnimateTrack(false)
            setCarouselIndex((current) => current >= bannerImages.length * 2 ? current - bannerImages.length : current + bannerImages.length)
            requestAnimationFrame(() => setAnimateTrack(true))
        }
    }

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "mouse" && event.button !== 0) return
        pointerStart.current = { x: event.clientX, width: event.currentTarget.clientWidth, pointerId: event.pointerId }
        event.currentTarget.setPointerCapture(event.pointerId)
        setIsDragging(true)
        setAnimateTrack(false)
    }

    const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!pointerStart.current || pointerStart.current.pointerId !== event.pointerId) return
        setDragOffset(event.clientX - pointerStart.current.x)
    }

    const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
        const start = pointerStart.current
        if (!start || start.pointerId !== event.pointerId) return
        const distance = event.clientX - start.x
        const threshold = Math.max(32, start.width * 0.14)
        pointerStart.current = null
        setIsDragging(false)
        setDragOffset(0)
        setAnimateTrack(true)
        if (Math.abs(distance) > 8) {
            suppressClick.current = true
            window.setTimeout(() => { suppressClick.current = false }, 0)
        }
        if (Math.abs(distance) >= threshold) {
            const steps = Math.min(bannerImages.length - 1, Math.max(1, Math.round(Math.abs(distance) / start.width)))
            setCarouselIndex((current) => current + (distance < 0 ? steps : -steps))
        }
    }

    const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
        const distance = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.shiftKey ? event.deltaY : 0
        if (!distance) return
        event.preventDefault()
        wheelDistance.current += distance
        if (!wheelLatched.current && Math.abs(wheelDistance.current) >= 45) {
            setCarouselIndex((current) => current + (wheelDistance.current > 0 ? 1 : -1))
            wheelLatched.current = true
        }
        if (wheelResetTimer.current !== null) window.clearTimeout(wheelResetTimer.current)
        wheelResetTimer.current = window.setTimeout(() => { wheelDistance.current = 0; wheelLatched.current = false }, 90)
    }

    const selectDot = (target: number) => {
        const forward = (target - activeDot + bannerImages.length) % bannerImages.length
        const shift = forward > bannerImages.length / 2 ? forward - bannerImages.length : forward
        setCarouselIndex((current) => current + shift)
    }

    return (
        <div className="hh-feature-banner" onWheel={handleWheel}>
            <div
                className={`hh-carousel-viewport ${isDragging ? "is-dragging" : ""}`}
                role="region"
                aria-label="Banners exclusivos da Mel Santos"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                onClickCapture={(event) => {
                    if (suppressClick.current) {
                        event.preventDefault()
                        event.stopPropagation()
                        suppressClick.current = false
                    }
                }}
            >
                <div
                    className="hh-banner-track"
                    onTransitionEnd={finishTransition}
                    style={{
                        transform: `translate3d(calc(${-carouselIndex * 100 / totalSlides}% + ${dragOffset}px), 0, 0)`,
                        transition: animateTrack && !isDragging ? "transform 680ms cubic-bezier(.34, 1.56, .64, 1)" : "none",
                    }}
                >
                    {Array.from({ length: totalSlides }, (_, slidePosition) => {
                        const photoIndex = slidePosition % bannerImages.length
                        return (
                            <a className="hh-feature-slide" href="#assinaturas" key={`${slidePosition}-${bannerImages[photoIndex]}`} draggable={false} tabIndex={slidePosition === carouselIndex ? 0 : -1} aria-hidden={slidePosition !== carouselIndex}>
                                <span className="hh-feature-image"><img className={photoIndex === 0 && slidePosition === carouselIndex ? "hh-feature-photo is-attention" : "hh-feature-photo"} src={bannerImages[photoIndex]} alt={`Banner exclusivo ${photoIndex + 1} da Mel Santos`} draggable={false} loading={Math.abs(slidePosition - carouselIndex) < 3 ? "eager" : "lazy"} /></span>
                                <span className="hh-feature-tag">FAÇO ENCONTROS!</span>
                            </a>
                        )
                    })}
                </div>
            </div>
            <a className="hh-banner-meta" href="#assinaturas">
                <img className="hh-banner-avatar" src="/images/perfilModelo.jpg" alt="" />
                <span className="hh-banner-copy"><b>Posso ser sua 😈</b><small>@melsantos</small></span>
                {city && <span className="hh-banner-location">Ela está em {city} agora!</span>}
                <span className="hh-banner-brand">happy <b>hot</b></span>
            </a>
            <div className="hh-carousel-dots" role="group" aria-label="Escolher banner">
                {bannerImages.map((_, dotIndex) => (
                    <button key={dotIndex} type="button" aria-label={`Mostrar banner ${dotIndex + 1}`} aria-current={activeDot === dotIndex ? "true" : undefined} onClick={() => selectDot(dotIndex)} />
                ))}
            </div>
        </div>
    )
}


export default function PrivacyPage() {
    const [leadCity, setLeadCity] = useState("")

    useEffect(() => {
        let cancelled = false
        fetch("/api/lead-location", { cache: "no-store" })
            .then((response) => response.ok ? response.json() as Promise<{ city?: string }> : null)
            .then((location) => {
                if (!cancelled && location?.city) setLeadCity(location.city)
            })
            .catch(() => undefined)
        return () => { cancelled = true }
    }, [])

    // FAQ state
    const [openFaq, setOpenFaq] = useState<number | null>(null)

    // PIX Modal states
    const [pixModalOpen, setPixModalOpen] = useState(false)
    const [pixStep, setPixStep] = useState<"method" | "form" | "loading" | "bank" | "pix" | "success" | "card-pending" | "error">("method")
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

    const abrirPixDireto = (planLabel: string, amount: number) => {
        void fetch("/api/pix/create", { method: "GET", cache: "no-store" }).catch(() => undefined)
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
        setPixStep("method")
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
        setPixStep("method")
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
        { q: "O acesso é liberado na hora?", a: "Sim. Assim que o pagamento for aprovado, o acesso é liberado e as instruções chegam no e-mail informado." },
        { q: "Quais formas de pagamento posso usar?", a: "Você pode pagar com Pix ou cartão. As opções aparecem ao iniciar a compra." },
        { q: "A cobrança aparece com discrição?", a: "A cobrança é processada com segurança pelo gateway de pagamento. Confira os dados exibidos antes de concluir." },
        { q: "Como falo com a Mel?", a: "Use o botão de WhatsApp nesta página para abrir a conversa." },
        { q: "Como funciona o acesso ao conteúdo?", a: "Depois da confirmação do pagamento, você recebe por e-mail as informações para entrar na área de conteúdo." },
    ]

    return (
        <div className="privacy-container hh-page">
            <main id="inicio" className="hh-main">
                <section className="hh-hero" aria-label="Perfil de Mel Santos">
                    {/* Foto provisória de fundo: pode ser trocada manualmente quando houver uma imagem própria. */}
                    <img className="hh-cover" src="/images/BgModelo.webp" alt="background" fetchPriority="high" />
                    <div className="hh-hero-shade" />
                    <div className="hh-profile-card">
                        <img className="hh-avatar" src="/images/perfilModelo.jpg" alt="Retrato de Mel Santos" />
                        <div className="hh-profile-copy"><h1>Mel Santos, 21<span className="hh-verified" aria-label="perfil verificado">✓</span></h1><p>@melsantos</p></div>
                        <BannerCarousel city={leadCity} />
                    </div>
                </section>
                <section className="hh-preview-section" aria-labelledby="hh-preview-title"><div className="hh-section-heading"><div><span className="hh-kicker">UM GOSTINHO DO QUE VEM AÍ</span><h2 id="hh-preview-title">Prévia exclusiva 🔥</h2></div><span className="hh-private-pill"><span /> conteúdo privado 🚫</span></div>
                    <div className="hh-preview-grid">{posts.map((post, i) => <button key={post.video} className="hh-preview-card" onClick={() => abrirPixDireto("Acesso completo", 19.90)} aria-label={`Desbloquear vídeo exclusivo ${i + 1}: ${post.description}`}><span className="hh-preview-media"><LazyVideo src={post.video} className="hh-preview-video" wrapperStyle={{ position: "absolute", inset: 0 }} style={{ width: "100%", height: "100%", transform: `scale(${post.style.scale})`, objectPosition: post.style.objectPosition, objectFit: "cover" }} playsInline muted loop autoPlay /><span className="hh-preview-vignette" /><span className="hh-lock" aria-hidden="true">✦</span><span className="hh-preview-label">PRÉVIA {String(i + 1).padStart(2, "0")}</span><span className="hh-play" aria-hidden="true">▶</span></span><span className="hh-preview-caption"><span>{post.description}</span><span>Desbloquear <b>↗</b></span></span></button>)}</div>
                    <p className="hh-preview-note">As prévias aparecem desfocadas. Assine para desbloquear o conteúdo completo.</p>
                </section>
                <section id="assinaturas" className="hh-plans" aria-labelledby="hh-plans-title"><div className="hh-plans-copy"><span className="hh-kicker">ESCOLHA SEU ACESSO 💞</span><h2 id="hh-plans-title">Seu próximo<br />momento favorito.</h2><p>Todos os planos liberam acesso imediato ao conteúdo exclusivo da Mel.</p><div className="hh-safe-note"><span aria-hidden="true">✓</span> Pagamento seguro <i /> Acesso imediato</div></div><div className="hh-plan-list">
                    <button className="hh-plan" onClick={() => abrirPixDireto("Essencial", 19.90)}><span className="hh-plan-icon">01</span><span className="hh-plan-detail"><b>Essencial</b><small>Uma experiência sem limites</small></span><span className="hh-plan-price">R$ 19,90 <b>↗</b></span></button>
                    <button className="hh-plan hh-plan-featured" onClick={() => abrirPixDireto("Favorito", 29.90)}><span className="hh-plan-ribbon">MAIS ESCOLHIDO</span><span className="hh-plan-icon">02</span><span className="hh-plan-detail"><b>Favorito</b><small>Mais conteúdo, mais momentos</small></span><span className="hh-plan-price">R$ 29,90 <b>↗</b></span></button>
                    <button className="hh-plan" onClick={() => abrirPixDireto("Completo", 34.90)}><span className="hh-plan-icon">03</span><span className="hh-plan-detail"><b>Completo</b><small>A experiência completa da Mel</small></span><span className="hh-plan-price">R$ 34,90 <b>↗</b></span></button></div></section>
                <a href="/whatsapp" className="hh-whatsapp"><span className="hh-whatsapp-icon" aria-hidden="true"><svg viewBox="0 0 32 32" width="22" height="22" fill="currentColor"><path d="M16.02 3C8.86 3 3.04 8.8 3.04 15.94c0 2.28.6 4.5 1.74 6.47L3 29l6.77-1.77a13 13 0 0 0 6.24 1.58h.01C23.18 28.81 29 23 29 15.86 29 12.4 27.65 9.15 25.2 6.7A12.9 12.9 0 0 0 16.02 3Zm0 23.62h-.01c-1.9 0-3.77-.51-5.4-1.48l-.39-.23-4.02 1.05 1.07-3.91-.25-.4a10.76 10.76 0 0 1-1.65-5.71c0-5.89 4.8-10.68 10.7-10.68 2.85 0 5.54 1.11 7.56 3.13a10.6 10.6 0 0 1 3.13 7.55c0 5.89-4.8 10.68-10.74 10.68Zm5.87-8c-.32-.16-1.9-.94-2.19-1.05-.3-.1-.51-.16-.73.16-.21.32-.84 1.05-1.03 1.27-.19.21-.38.24-.7.08-.32-.16-1.35-.5-2.57-1.59-.95-.84-1.59-1.88-1.78-2.2-.19-.32-.02-.49.14-.65.14-.14.32-.38.48-.57.19-.19.21-.32.32-.54.1-.21.05-.4-.03-.56-.08-.16-.73-1.75-1-2.39-.27-.62-.53-.54-.73-.55h-.62c-.21 0-.56.08-.86.4-.3.32-1.13 1.1-1.13 2.69s1.16 3.12 1.32 3.34c.16.21 2.28 3.48 5.52 4.88.77.33 1.37.53 1.83.68.77.24 1.47.13 2.02.13.62-.09 1.9-.78 2.17-1.53.27-.75.27-1.4.19-1.53-.08-.14-.3-.22-.62-.38Z" /></svg></span><span><b>Converse comigo no WhatsApp 🥵</b><small>Chama no WhatsApp e vem falar com a gente.</small></span><span className="hh-whatsapp-link">Conversar <b>→</b></span></a>
                <section className="hh-faq" aria-labelledby="hh-faq-title"><div className="hh-faq-intro"><span className="hh-kicker">TUDO BEM EXPLICADO</span><h2 id="hh-faq-title">Ficou com<br />alguma dúvida?</h2><p>Respondemos as perguntas mais comuns por aqui.</p></div><div className="hh-faq-list">{faqItems.map((item, index) => <div key={item.q} className={`hh-faq-item ${openFaq === index ? "is-open" : ""}`}><button aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? null : index)}><span>{item.q}</span><i aria-hidden="true">{openFaq === index ? "−" : "+"}</i></button><div className="hh-faq-answer">{item.a}</div></div>)}</div></section>
            </main>
            <ActivityToasts disabled={pixModalOpen} onOpenPix={() => abrirPixDireto("Acesso completo", 19.90)} />
            <footer className="hh-footer"><a className="hh-brand" href="#inicio"><span className="hh-brand-mark" aria-hidden="true"><img src="/images/happy-hot-icon.png" alt="" /></span><span>happy <b>hot</b></span></a><span>Conteúdo exclusivo para maiores de 18 anos.</span><span>© {new Date().getFullYear()} Happy Hot</span></footer>
            {/* PIX Modal */}
            {pixModalOpen && (
                <div className="pix-overlay pix-roxo" onClick={(event) => event.target === event.currentTarget && fecharPixModal()} onKeyDown={(event) => event.key === "Escape" && fecharPixModal()}>
                    <div className="pix-modal" role="dialog" aria-modal="true" aria-label="Pagamento" tabIndex={-1}>
                        <div className="pix-header">
                            <div className="pix-header-top">
                                <div className="pix-header-label">{pixStep === "method" ? "Escolha a forma de pagamento" : paymentMethod === "card" ? "Pagamento via cartão" : "Pagamento via Pix"}</div>
                                <button type="button" onClick={fecharPixModal} className="pix-close" aria-label="Fechar">×</button>
                            </div>
                            <div className="pix-header-amount">R$ {pixAmount.toFixed(2).replace('.', ',')}</div>
                            <div className="pix-header-plan">{pixPlanLabel}</div>
                        </div>
                        {pixStep !== "error" && <ol className="pix-steps">{["Método", "Dados", "Pagamento", "Acesso"].map((nome, index) => {
                            const current = pixStep === "success" ? 3 : ["bank", "pix", "card-pending", "loading"].includes(pixStep) ? 2 : pixStep === "form" ? 1 : 0
                            return <li key={nome} className={index <= current ? "ativo" : ""} aria-current={index === current ? "step" : undefined}>{nome}</li>
                        })}</ol>}
                        <div className="pix-body">
                            <PopupCarousel />
                            {pixStep === "method" && <div className="pix-method-step">
                                <p className="pix-form-desc">Escolha como deseja pagar.</p>
                                <div className="pix-methods">
                                    <button type="button" onClick={() => { setPaymentMethod("pix"); setPixStep("form") }} className="pix-method"><strong>Pix</strong><small>Copia e cola ou QR Code</small></button>
                                    <button type="button" onClick={() => { setPaymentMethod("card"); setPixStep("form") }} className="pix-method"><strong>Cartão</strong><small>Processado pela Cakto</small></button>
                                </div>
                            </div>}
                            {pixStep === "form" && <div className="pix-form" onKeyDown={(event) => {
                                if (event.key === "Enter" && paymentMethod === "pix" && event.target instanceof HTMLInputElement) confirmarDadosEGerarPix()
                            }}>
                                <button type="button" className="pix-back" onClick={() => setPixStep("method")}>‹ Alterar forma de pagamento</button>
                                <p className="pix-form-desc">{paymentMethod === "pix" ? "Informe seus dados para gerar o Pix." : "Informe seus dados para pagar com cartão."}</p>
                                <div className="pix-field"><label htmlFor="pix-name">Nome completo</label><input id="pix-name" type="text" autoComplete="name" placeholder="Seu nome completo" maxLength={100} value={pixFormName} onChange={(event) => setPixFormName(event.target.value)} className={pixFormNameError ? "error" : ""} />{pixFormNameError && <span className="pix-error">{pixFormNameError}</span>}</div>
                                <div className="pix-field"><label htmlFor="pix-email">E-mail</label><input id="pix-email" type="email" autoComplete="email" placeholder="seu@email.com" maxLength={255} value={pixFormEmail} onChange={(event) => setPixFormEmail(event.target.value)} className={pixFormEmailError ? "error" : ""} />{pixFormEmailError && <span className="pix-error">{pixFormEmailError}</span>}</div>
                                {paymentMethod === "pix" && <div className="pix-row">
                                    <div className="pix-field"><label htmlFor="pix-phone">Celular com DDD</label><input id="pix-phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="(11) 99999-9999" maxLength={15} value={pixFormPhone} onChange={(event) => setPixFormPhone(formatBrazilianPhone(event.target.value))} className={pixFormPhoneError ? "error" : ""} />{pixFormPhoneError && <span className="pix-error">{pixFormPhoneError}</span>}</div>
                                    <div className="pix-field"><label htmlFor="pix-cpf">CPF</label><input id="pix-cpf" type="text" autoComplete="off" inputMode="numeric" placeholder="000.000.000-00" maxLength={14} value={pixFormCpf} onChange={(event) => setPixFormCpf(formatCpf(event.target.value))} className={pixFormCpfError ? "error" : ""} />{pixFormCpfError && <span className="pix-error">{pixFormCpfError}</span>}</div>
                                </div>}
                                {paymentMethod === "pix" ? <button type="button" onClick={confirmarDadosEGerarPix} className="pix-submit">Gerar Pix</button> : pixFormName.trim().length >= 3 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pixFormEmail.trim()) ? <CaktoCardForm name={pixFormName.trim()} email={pixFormEmail.trim()} amount={pixAmount} product="content" onSuccess={(transactionId, paid) => { setPixTransactionId(transactionId); setPixStep(paid ? "success" : "card-pending") }} /> : <p className="pix-disclaimer">Informe seu nome e e-mail para continuar com o cartão.</p>}
                                <p className="pix-disclaimer">🔒 Dados usados apenas para emissão do pagamento</p>
                            </div>}
                            {pixStep === "loading" && <div className="pix-loading pix-state"><div className="pix-spinner" /><p className="pix-loading-title">Gerando seu Pix...</p><p className="pix-loading-sub">Aguarde um instante</p></div>}
                            {pixStep === "card-pending" && <div className="pix-waiting pix-state"><div className="pix-blink" /><span>Pagamento enviado. Aguardando a confirmação da Cakto...</span></div>}
                            {pixStep === "bank" && <div className="pix-bank-select">
                                <h3>Qual banco você prefere utilizar?</h3><p>Escolha seu banco. Vamos preparar o Pix para você copiar.</p>
                                <div className="pix-bank-search"><span aria-hidden="true">⌕</span><input aria-label="Pesquisar banco" placeholder="Pesquisar banco" value={bankSearch} onChange={(event) => setBankSearch(event.target.value)} /></div>
                                <div className="pix-bank-list" role="list" aria-label="Bancos disponíveis">{bancosFiltrados.map((banco) => {
                                    const icone = bancosIcones[banco]
                                    const Icon = banks.find(({ slug }) => slug === icone.nome)?.Icon
                                    return <button type="button" key={banco} className="pix-bank-option" onClick={() => selecionarBanco(banco)}><span className="pix-bank-icon">{Icon ? <Icon size={32} radius={8} className="pix-bank-svg" title={banco} /> : <SvgIcone nome={icone.nome} cor="#ffffff" tamanho={32} className="pix-bank-svg" />}</span><span>{banco.trim()}</span><span className="pix-bank-arrow">›</span></button>
                                })}{bancosFiltrados.length === 0 && <p className="pix-bank-empty">Nenhum banco encontrado.</p>}</div>
                                <button type="button" className="pix-bank-skip" onClick={() => selecionarBanco("Outros bancos")}>Continuar sem escolher</button>
                            </div>}
                            {pixStep === "pix" && <div className="pix-content">
                                <ol className="pix-howto"><li>Copie o código Pix.</li><li>No app do seu banco, abra Pix Copia e Cola.</li><li>Cole o código e confirme o pagamento.</li></ol>
                                <div className="pix-code-box"><span className="pix-code">{pixCode}</span><button type="button" onClick={copiarPix} className="pix-copy">📋 Copiar</button></div>
                                <button type="button" onClick={copiarPix} className="pix-submit pix-copy-again">{pixCopied ? "Copiar código novamente" : "Copiar código Pix"}</button><p className="pix-feedback" aria-live="polite">{pixCopied ? "✓ Código copiado" : ""}</p>
                                <div className="pix-waiting"><div className="pix-blink" /><span>Aguardando pagamento...</span></div><p className="pix-expiry">QR Code expira em <strong>{pixTimer}</strong></p>
                                <button type="button" className="pix-bank-skip" aria-expanded={showPixQr} onClick={() => setShowPixQr(!showPixQr)}>{showPixQr ? "Ocultar QR Code" : "Mostrar QR Code"}</button>
                                {showPixQr && <><p className="pix-scan-label">Escaneie o QR Code para pagar</p><div className="pix-qr-wrapper"><img src={pixQrUrl} alt="QR Code Pix" className="pix-qr" /></div></>}
                                <button type="button" className="pix-bank-skip" onClick={() => { setBankSearch(""); setPixStep("bank") }}>Escolher outro banco</button>
                            </div>}
                            {pixStep === "success" && <div className="pix-success pix-state"><div className="pix-success-icon">🎉</div><h3>Pagamento confirmado!</h3><p>Seu acesso foi liberado. Verifique seu e-mail para o login.</p><button type="button" onClick={fecharPixModal} className="pix-success-btn pix-submit">Fechar</button></div>}
                            {pixStep === "error" && <div className="pix-error-state pix-state"><div className="pix-error-icon">⚠️</div><p>{pixErrorMsg || "Erro ao gerar Pix. Tente novamente."}</p><button type="button" onClick={fecharPixModal} className="pix-error-btn pix-submit">Fechar</button></div>}
                        </div>
                    </div>
                </div>
            )}
        </div >
    )
}
