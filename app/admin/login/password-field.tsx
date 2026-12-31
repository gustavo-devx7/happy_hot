"use client";

import { useState } from "react";
import styles from "./admin-login.module.css";

export function AdminPasswordField() {
  const [visible, setVisible] = useState(false);

  return (
    <div className={styles.passwordWrap}>
      <input
        id="admin-password"
        className={styles.passwordInput}
        required
        name="password"
        type={visible ? "text" : "password"}
        autoComplete="current-password"
        placeholder="Digite a senha do admin"
      />
      <button
        className={styles.passwordToggle}
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
        aria-pressed={visible}
      >
        {visible ? (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18" /><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.2-2.3 3.3M6.2 6.2C4.1 7.5 2.8 9.7 2.5 12c.5 1.2 1.6 2.8 3.4 4A10.5 10.5 0 0 0 12 19c1.1 0 2.1-.2 3-.6" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" /><circle cx="12" cy="12" r="3" /></svg>
        )}
      </button>
    </div>
  );
}
