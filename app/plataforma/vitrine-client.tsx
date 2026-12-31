"use client";

import { useEffect, useState, type MouseEvent } from "react";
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
const IconArrow = () => (
    <svg {...icon} width={17} height={17}><path d="M7 17 17 7M8 7h9v9" /></svg>
);
const IconLogout = () => (
    <svg {...icon} width={16} height={16}><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" /></svg>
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
        <a className={styles.card} href={destino} onClick={abrir} aria-label={`Abrir perfil de ${modelo.nome}`}>
            <div className={styles.cover}>
                {modelo.foto ? (
                    <img src={modelo.foto} alt={`Foto de ${modelo.nome}`} loading="lazy" decoding="async" />
                ) : (
                    <div className={styles.placeholder}>Foto em breve</div>
                )}
                <span className={styles.cardArrow}><IconArrow /></span>
                <div className={styles.cardInfo}>
                    <div className={styles.stats}>
                        <span className={styles.stat}><IconPhoto />{modelo.totalFotos}+ fotos</span>
                        <span className={styles.stat}><IconVideo />{modelo.totalVideos}+ vídeos</span>
                    </div>
                    <h2 className={styles.name}>{modelo.nome}</h2>
                    <p className={styles.handle}>{modelo.slug}</p>
                </div>
            </div>
        </a>
    );
}

export default function Vitrine({ modelos }: { modelos: Modelo[] }) {
    const [busca, setBusca] = useState("");
    const [termo, setTermo] = useState("");

    useEffect(() => {
        const timeout = window.setTimeout(() => setTermo(busca.trim().toLowerCase()), 250);
        return () => window.clearTimeout(timeout);
    }, [busca]);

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
                <div className={styles.barInner}>
                    <img className={styles.logo} src="/images/happy-hot-logo.svg" alt="Happy Hot" />
                    <button type="button" className={styles.logout} onClick={sair}><IconLogout /> Sair</button>
                </div>
            </header>

            <main className={styles.main}>
                <section className={styles.intro}>
                    <span className={styles.eyebrow}>BIBLIOTECA EXCLUSIVA</span>
                    <h1 className={styles.title}>Sua biblioteca</h1>
                    <p className={styles.lead}>Escolha um perfil para acessar as fotos e os vídeos incluídos na sua assinatura.</p>
                </section>

                <div className={styles.tools}>
                    <div className={styles.search}>
                        <span className={styles.searchIcon}><IconSearch /></span>
                        <input
                            className={styles.input}
                            type="search"
                            placeholder="Buscar perfil ou @usuário"
                            aria-label="Buscar perfil"
                            value={busca}
                            onChange={(e) => setBusca(e.target.value)}
                        />
                    </div>
                    <p className={styles.count} aria-live="polite"><span>{String(filtradas.length).padStart(2, "0")}</span> {filtradas.length === 1 ? "perfil disponível" : "perfis disponíveis"}</p>
                </div>

                {filtradas.length > 0 ? (
                    <ul className={`${styles.grid} ${filtradas.length === 1 ? styles.gridSingle : ""}`}>
                        {filtradas.map((m) => (
                            <li key={m.id}><CardModelo modelo={m} /></li>
                        ))}
                    </ul>
                ) : (
                    <div className={styles.empty}>
                        <span className={styles.emptyIcon}><IconSearch /></span>
                        <h2 className={styles.emptyTitle}>{termo ? "Nenhum perfil encontrado" : "Perfis indisponíveis"}</h2>
                        <p className={styles.emptyText}>
                            {termo
                                ? `Não encontramos “${busca.trim()}”. Tente outro nome ou @usuário.`
                                : "Ainda não há perfis disponíveis na sua biblioteca."}
                        </p>
                        {termo && <button type="button" className={styles.action} onClick={() => setBusca("")}>Limpar busca</button>}
                    </div>
                )}
            </main>
        </div>
    );
}
