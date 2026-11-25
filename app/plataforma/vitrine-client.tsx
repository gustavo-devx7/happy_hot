"use client";

import { useState, type MouseEvent } from "react";
import { redirectWithParams } from "../../lib/redirect";
import { fontVars } from "../styles/fonts";
import styles from "./vitrine.module.css";

export interface Modelo {
    id: number;
    nome: string;
    slug: string;
    pasta: string;
    totalFotos: number;
    totalVideos: number;
    foto: string | null; // null = placeholder até você adicionar
}

const icon = { width: 15, height: 15, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const IconSearch = () => (
    <svg {...icon} width={20} height={20}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
);
const IconPhoto = () => (
    <svg {...icon}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
);
const IconVideo = () => (
    <svg {...icon}><polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" /></svg>
);

function CardModelo({ modelo }: { modelo: Modelo }) {
    const destino = "/plataforma" + modelo.pasta;

    // Mantém os parâmetros de campanha (UTM) ao navegar, mas deixa abrir em nova aba normalmente.
    function abrir(event: MouseEvent<HTMLAnchorElement>) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        redirectWithParams(destino);
    }

    return (
        <a className={styles.card} href={destino} onClick={abrir}>
            <div className={styles.cover}>
                {modelo.foto ? (
                    <img src={modelo.foto} alt={`Foto de ${modelo.nome}`} loading="lazy" decoding="async" />
                ) : (
                    <div className={styles.placeholder}>Foto em breve</div>
                )}
            </div>
            <h3 className={styles.name}>{modelo.nome}</h3>
            <p className={styles.handle}>{modelo.slug}</p>
            <div className={styles.stats}>
                <span className={styles.stat}><IconPhoto />{modelo.totalFotos}+ fotos</span>
                <span className={styles.stat}><IconVideo />{modelo.totalVideos}+ vídeos</span>
            </div>
        </a>
    );
}

export default function Vitrine({ modelos }: { modelos: Modelo[] }) {
    const [busca, setBusca] = useState("");
    const termo = busca.trim().toLowerCase();

    const filtradas = modelos.filter(
        (m) => m.nome.toLowerCase().includes(termo) || m.slug.toLowerCase().includes(termo)
    );

    async function sair() {
        try {
            await fetch("/api/auth/logout", { method: "POST" });
        } finally {
            redirectWithParams("/entrar");
        }
    }

    return (
        <div className={`${styles.page} ${fontVars}`}>
            <header className={styles.bar}>
                <img className={styles.logo} src="/images/happy-hot-logo.svg" alt="Happy Hot" />
                <button type="button" className={styles.logout} onClick={sair}>Sair</button>
            </header>

            <main className={styles.main}>
                <h1 className={styles.title}>Perfis</h1>
                <p className={styles.lead}>Escolha um perfil para ver as fotos e os vídeos.</p>

                <div className={styles.tools}>
                    <div className={styles.search}>
                        <span className={styles.searchIcon}><IconSearch /></span>
                        <input
                            className={styles.input}
                            type="search"
                            placeholder="Buscar por nome ou @usuário"
                            aria-label="Buscar perfil"
                            value={busca}
                            onChange={(e) => setBusca(e.target.value)}
                        />
                    </div>
                    <p className={styles.count} aria-live="polite">
                        {filtradas.length} {filtradas.length === 1 ? "perfil" : "perfis"}
                    </p>
                </div>

                {filtradas.length > 0 ? (
                    <ul className={styles.grid}>
                        {filtradas.map((m) => (
                            <li key={m.id}><CardModelo modelo={m} /></li>
                        ))}
                    </ul>
                ) : (
                    <div className={styles.empty}>
                        <h2 className={styles.emptyTitle}>Nenhum perfil encontrado</h2>
                        <p className={styles.emptyText}>Confira a grafia ou busque por outro nome.</p>
                        <button type="button" className={styles.action} onClick={() => setBusca("")}>Limpar busca</button>
                    </div>
                )}
            </main>
        </div>
    );
}
