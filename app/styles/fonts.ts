import { Fraunces, Figtree } from "next/font/google"

export const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap" })
export const ui = Figtree({ subsets: ["latin"], variable: "--font-ui", display: "swap" })

export const fontVars = `${display.variable} ${ui.variable}`
