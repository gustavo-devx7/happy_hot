"use client"

import { useEffect, useState } from "react"
import { svgIconeAsync } from "@edusites/icons/core"

type SvgIconeProps = {
    nome: string
    cor?: string
    tamanho?: number
    className?: string
}

export default function SvgIcone({ nome, cor = "currentColor", tamanho = 24, className }: SvgIconeProps) {
    const [svg, setSvg] = useState("")

    useEffect(() => {
        let active = true
        setSvg("")
        svgIconeAsync({ nome, cor, tamanho, className }).then((result) => {
            if (active) setSvg(result ?? "")
        }).catch(() => {
            if (active) setSvg("")
        })

        return () => {
            active = false
        }
    }, [nome, cor, tamanho, className])

    return <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
}
