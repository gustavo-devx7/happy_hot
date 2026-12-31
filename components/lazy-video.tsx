"use client"

import { useEffect, useRef, useState, type VideoHTMLAttributes } from "react"

interface LazyVideoProps extends VideoHTMLAttributes<HTMLVideoElement> {
    src: string
    eager?: boolean
    /** Distância antes do vídeo entrar na tela em que o carregamento já começa (default: 200px) */
    rootMargin?: string
    /** Estilo/props do wrapper que fica no lugar do vídeo antes dele ser carregado */
    wrapperStyle?: React.CSSProperties
    wrapperClassName?: string
}

/**
 * Só monta a tag <video> (e portanto só baixa o arquivo) quando o elemento
 * está prestes a entrar na viewport. Antes disso, renderiza um placeholder
 * leve no lugar, evitando carregar mídia que o usuário talvez nunca veja.
 */
export default function LazyVideo({
    src,
    eager = false,
    rootMargin = "200px",
    wrapperStyle,
    wrapperClassName,
    style,
    ...videoProps
}: LazyVideoProps) {
    const containerRef = useRef<HTMLDivElement | null>(null)
    const videoRef = useRef<HTMLVideoElement | null>(null)
    const [shouldLoad, setShouldLoad] = useState(eager)
    const [isInView, setIsInView] = useState(eager)

    useEffect(() => {
        const el = containerRef.current
        if (!el) return
        if (eager) {
            setIsInView(true)
            return
        }

        // Fallback para navegadores sem suporte a IntersectionObserver
        if (typeof IntersectionObserver === "undefined") {
            setShouldLoad(true)
            setIsInView(true)
            return
        }

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setShouldLoad(true)
                    }
                    setIsInView(entry.isIntersecting)
                })
            },
            { rootMargin, threshold: 0.01 }
        )

        observer.observe(el)
        return () => observer.disconnect()
    }, [eager, rootMargin])

    useEffect(() => {
        if (!shouldLoad) return

        const video = videoRef.current
        if (!video) return

        if (video.muted === false) {
            video.muted = true
        }

        video.playsInline = true
        if (!isInView) {
            video.pause()
            return
        }

        video.play().catch(() => {
            // Alguns navegadores bloqueiam autoplay até o usuário interagir.
            // Em seguida, o vídeo continua carregando e fica pronto para reprodução.
        })
    }, [isInView, shouldLoad, src])

    return (
        <div
            ref={containerRef}
            style={{ width: "100%", height: "100%", ...wrapperStyle }}
            className={wrapperClassName}
        >
            {shouldLoad ? (
                <video
                    ref={videoRef}
                    src={src}
                    playsInline
                    muted
                    loop
                    style={style}
                    {...videoProps}
                    preload={isInView ? "auto" : "none"}
                    autoPlay={false}
                />
            ) : (
                <div style={{ width: "100%", height: "100%", background: "#0d1117", ...style }} />
            )}
        </div>
    )
}
