import { Figtree } from "next/font/google"

export const ui = Figtree({ subsets: ["latin"], variable: "--font-ui", display: "swap" })

export const fontVars = ui.variable
