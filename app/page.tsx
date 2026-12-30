"use client"

import React from "react"
import { redirectWithParams } from "../lib/redirect"
import styles from "./age-gate.module.css"

const AgeGate: React.FC = () => {
  function handleConfirm() {
    redirectWithParams("/conteudo")
  }

  function handleExit() {
    if (window.history.length > 1) {
      window.history.back()
      return
    }

    window.location.replace("about:blank")
  }

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="age-gate-title">
        <div className={styles.ageBadge} aria-hidden="true">18+</div>
        <h1 id="age-gate-title" className={styles.title}>Conteúdo para maiores de 18 anos</h1>
        <p className={styles.description}>
          Esta página pode conter conteúdo adulto.<br className={styles.desktopBreak} />
          Confirme sua idade para continuar.
        </p>
        <div className={styles.actions}>
          <button className={styles.confirmButton} onClick={handleConfirm}>
            Tenho 18 anos ou mais
          </button>
          <button className={styles.exitButton} onClick={handleExit}>
            Sair
          </button>
        </div>
      </section>
    </main>
  )
}

export default AgeGate
