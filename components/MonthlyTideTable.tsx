"use client";
import { getStateSlug } from "@/lib/states";
import { PORTS } from "@/lib/ports";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { TideDay } from "@/lib/tideUtils";
import { WEEKDAYS, WEEKDAYS_EN, MONTHS, coefColor, buildMonthRows } from "@/lib/monthlyTideCalc";
import { exportTidePdf } from "@/lib/exportTidePdf";
import { deslocarEventos, eventosDoAno, type RawEvento } from "@/lib/mareEventos";
import { useT, MONTHS_EN } from "@/lib/tideI18n";
import { tideDataUrl } from '@/lib/tideDataUrl';

interface MonthlyTideTableProps {
  eventos: TideDay[];
  portName: string;
  lat: number;
  lon: number;
  state?: string;
  referencePort?: {
    name: string;
    slug: string;
    distanceKm: number;
  };
  initialDateStr?: string;
  /** Offset UTC do local em minutos. Define o "hoje" do local (e não o do navegador). */
  utcOffsetMin?: number;
  /** Anos com tábua no servidor. Os que não estão em `eventos` são buscados ao escolher. */
  anosDisponiveis?: number[];
  /** Estação da Marinha (/dados/mare/[id].json) e defasagem da praia em relação a ela. */
  estacaoId?: string;
  offsetMinutes?: number;
  /** Pedido de fora da tabela para mostrar um mês (0-11), como o aviso do ano seguinte. */
  abrirEm?: { ano: number; mes: number } | null;
}

/** Largura (px) da imagem baixada, igual no celular e no PC. */
const LARGURA_IMAGEM = 860;

export default function MonthlyTideTable({ eventos, portName, lat, lon, state = "", referencePort, initialDateStr, utcOffsetMin, anosDisponiveis, estacaoId, offsetMinutes = 0, abrirEm }: MonthlyTideTableProps) {
  const { lang, s } = useT();
  const weekdays = lang === 'en' ? WEEKDAYS_EN : WEEKDAYS;
  const monthNames = lang === 'en' ? MONTHS_EN : MONTHS;
  const defaultYear = initialDateStr ? Number(initialDateStr.slice(0, 4)) : (eventos && eventos[0] ? Number(eventos[0].data.slice(0, 4)) : 2026);
  const defaultMonth = initialDateStr ? Number(initialDateStr.slice(5, 7)) - 1 : (eventos && eventos[0] ? Number(eventos[0].data.slice(5, 7)) - 1 : 0);

  const [now, setNow] = useState<Date | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(defaultMonth);
  const [exportando, setExportando] = useState<null | "pdf" | "imagem">(null);

  useEffect(() => {
    const n = new Date();
    setNow(n);
  }, []);

  useEffect(() => {
    if (!abrirEm) return;
    setSelectedYear(abrirEm.ano);
    setSelectedMonth(abrirEm.mes);
  }, [abrirEm]);

  const tabelaRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const todayRowRef = useRef<HTMLTableRowElement>(null);

  const today = useMemo(() => {
    if (!now) return '';
    if (typeof utcOffsetMin === 'number') {
      // "Hoje" no fuso do local (UTC + offset), não no do navegador.
      return new Date(now.getTime() + utcOffsetMin * 60_000).toISOString().slice(0, 10);
    }
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }, [now, utcOffsetMin]);

  // A página traz só o ano corrente (HTML e ISR menores). Os outros anos vêm de
  // /dados/mare/[id].json (arquivo estático na CDN), e só quando alguém os escolhe.
  const [tabuaCompleta, setTabuaCompleta] = useState<RawEvento[] | null>(null);
  const [erroTabua, setErroTabua] = useState(false);
  const mesStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}`;
  const mesNaPagina = useMemo(() => (eventos ?? []).some(e => e.data.startsWith(mesStr)), [eventos, mesStr]);
  const precisaBuscar = !mesNaPagina && !!estacaoId && !!anosDisponiveis?.includes(selectedYear);
  const carregando = precisaBuscar && !tabuaCompleta && !erroTabua;

  useEffect(() => {
    if (!carregando || !estacaoId) return;
    const ctrl = new AbortController();
    fetch(tideDataUrl(estacaoId), { signal: ctrl.signal })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { events: RawEvento[] }) => setTabuaCompleta(deslocarEventos(data.events, offsetMinutes)))
      .catch(err => {
        if (ctrl.signal.aborted) return;
        console.error("[MonthlyTideTable] Erro ao buscar a tábua:", err);
        setErroTabua(true);
      });
    return () => ctrl.abort();
  }, [carregando, estacaoId, offsetMinutes]);

  const eventosTabela = useMemo(
    () => (precisaBuscar ? (tabuaCompleta ? eventosDoAno(tabuaCompleta, selectedYear) : []) : eventos),
    [precisaBuscar, tabuaCompleta, selectedYear, eventos],
  );
  const semTabua = precisaBuscar && !tabuaCompleta;

  const rows = useMemo(() => {
    if (selectedYear === null || selectedMonth === null) return [];
    return buildMonthRows(eventosTabela, selectedYear, selectedMonth, lat, lon, today, weekdays, utcOffsetMin);
  }, [eventosTabela, selectedMonth, selectedYear, lat, lon, today, weekdays, utcOffsetMin]);

  // Rola SÓ a caixa da tabela (não a página) até o dia de hoje, deixando o dia
  // anterior visível acima. Em meses sem "hoje", volta ao topo.
  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const row = todayRowRef.current;
    if (!row) {
      container.scrollTop = 0;
      return;
    }
    const head = container.querySelector("thead") as HTMLElement | null;
    const top =
      row.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop -
      (head?.offsetHeight ?? 0) -
      row.offsetHeight;
    container.scrollTop = Math.max(0, top);
  }, [today, selectedMonth, selectedYear]);

  const availableYears = useMemo(() => {
    const years = new Set<number>(anosDisponiveis);
    if (now) years.add(now.getFullYear());
    if (eventos) eventos.forEach(e => { const y = parseInt(e.data.split('-')[0], 10); if (!isNaN(y)) years.add(y); });
    return Array.from(years).sort();
  }, [eventos, now, anosDisponiveis]);

  async function handleDownloadPdf() {
    if (exportando || semTabua || selectedMonth === null || selectedYear === null) return;
    setExportando("pdf");
    try {
      await exportTidePdf({
        portName,
        state,
        monthLabel: `${monthNames[selectedMonth]} ${selectedYear}`,
        rows,
        lang,
      });
    } catch (err) {
      console.error("[MonthlyTideTable] Erro ao gerar PDF:", err);
      alert(s.pdfError);
    } finally {
      setExportando(null);
    }
  }

  async function handleDownloadImage() {
    if (exportando || semTabua || !tabelaRef.current || selectedMonth === null || selectedYear === null) return;
    setExportando("imagem");

    // O html2canvas mede a linha de base do texto com um <img> temporário no <body>, e o
    // `img { display: block }` do Tailwind falseia a medida: os números sairiam deslocados.
    const ajusteTexto = document.createElement("style");
    ajusteTexto.textContent = 'body > div[style*="visibility: hidden"] > img { display: inline !important; }';
    document.head.appendChild(ajusteTexto);

    try {
      const { default: html2canvas } = await import("html2canvas");
      // Meses com muitas marés ficam altos: limita a escala para caber no canvas do iPhone (~16 MP).
      const linhas = rows.reduce((n, r) => n + Math.max(1, Math.ceil(r.mares.length / 4)), 0);
      const alturaEstimada = 300 + linhas * 90;
      const canvas = await html2canvas(tabelaRef.current, {
        backgroundColor: "#0f172a",
        scale: Math.min(2, Math.sqrt(15_000_000 / (LARGURA_IMAGEM * alturaEstimada))),
        useCORS: true,
        // Tudo é ajustado na cópia que o html2canvas desenha; a página não muda.
        // Largura de PC: no celular a imagem sai com todas as colunas.
        windowWidth: 1280,
        onclone: (_doc, copia) => {
          copia.style.width = `${LARGURA_IMAGEM}px`;
          copia.style.boxShadow = "none"; // a sombra interna sairia como uma moldura cinza
          copia.style.borderRadius = "0";
          copia.querySelectorAll<HTMLElement>("[data-tabua-rolagem]").forEach(el => {
            el.style.maxHeight = "none";
            el.style.overflow = "visible";
          });
          copia.querySelectorAll<HTMLElement>("thead, th, td").forEach(el => { el.style.position = "static"; });
          // O html2canvas corta o texto dos <select>: troca por texto comum.
          const periodo = copia.querySelector<HTMLElement>("[data-tabua-periodo]");
          if (periodo) {
            periodo.textContent = `${monthNames[selectedMonth]} ${selectedYear}`;
            periodo.style.cssText = "color:#e2e8f0;font-weight:700;font-size:1rem";
          }
        },
      });
      const link = document.createElement("a");
      const nome = `tabua-de-mare-${portName.toLowerCase().replace(/\s+/g, "-")}-${monthNames[selectedMonth].toLowerCase()}-${selectedYear}.png`;
      link.download = nome;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("[MonthlyTideTable] Erro ao gerar imagem:", err);
      alert(s.imageError);
    } finally {
      ajusteTexto.remove();
      setExportando(null);
    }
  }

  if (!rows.length || selectedYear === null || selectedMonth === null) return (
    <div className="classic-card text-center text-gray-400 py-8">{s.noDataPeriod}</div>
  );

  return (
    <div ref={tabelaRef} style={{
      background: "linear-gradient(135deg, #0f172a 0%, #0d1f3c 100%)",
      borderRadius: "20px",
      overflow: "hidden",
      boxShadow: "0 25px 60px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
      border: "1px solid rgba(255,255,255,0.06)",
    }}>
      {/* Header */}
      <div style={{
        padding: "1.25rem 1.5rem",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        background: "rgba(255,255,255,0.02)",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "0.75rem",
        justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <span style={{ fontSize: "1.2rem" }}>🌊</span>
          <span style={{ fontWeight: 700, fontSize: "1rem", color: "#e2e8f0", letterSpacing: "-0.01em" }}>
            {s.tideTable} — {portName}
          </span>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: "1rem", marginRight: "0.5rem" }}>
            <span style={{ color: "#60a5fa", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.5px" }}>▲ {s.high}</span>
            <span style={{ color: "#fb923c", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.5px" }}>▼ {s.low}</span>
          </div>
          <div data-tabua-periodo style={{ display: "contents" }}>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            style={{
              background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
              color: "#e2e8f0", borderRadius: "8px", padding: "0.3rem 0.6rem",
              fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", outline: "none",
            }}
          >
            {monthNames.map((m, idx) => <option key={m} value={idx} style={{ background: "#1e293b" }}>{m}</option>)}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            style={{
              background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
              color: "#e2e8f0", borderRadius: "8px", padding: "0.3rem 0.6rem",
              fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", outline: "none",
            }}
          >
            {availableYears.map(y => <option key={y} value={y} style={{ background: "#1e293b" }}>{y}</option>)}
          </select>
          </div>
        </div>
      </div>

      {/* Barra de exportação */}
      <div
        data-html2canvas-ignore="true"
        style={{
          padding: "0.65rem 1.5rem",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          background: "rgba(0,0,0,0.15)",
          display: "flex",
          gap: "0.6rem",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: "0.7rem", color: "#64748b", fontWeight: 600, marginRight: "0.25rem" }}>
          {s.goOffline}
        </span>
        <button
          onClick={handleDownloadPdf}
          disabled={exportando !== null || semTabua}
          style={{
            display: "flex", alignItems: "center", gap: "0.4rem",
            background: "rgba(59,130,246,0.12)", border: "1px solid rgba(96,165,250,0.3)",
            color: "#93c5fd", borderRadius: "999px", padding: "0.4rem 0.9rem",
            fontSize: "0.75rem", fontWeight: 700, cursor: exportando ? "wait" : "pointer",
            opacity: exportando && exportando !== "pdf" ? 0.5 : 1,
          }}
        >
          📄 {exportando === "pdf" ? s.downloadPdfLoading : s.downloadPdf}
        </button>
        <button
          onClick={handleDownloadImage}
          disabled={exportando !== null || semTabua}
          style={{
            display: "flex", alignItems: "center", gap: "0.4rem",
            background: "rgba(251,146,60,0.12)", border: "1px solid rgba(251,146,60,0.3)",
            color: "#fdba74", borderRadius: "999px", padding: "0.4rem 0.9rem",
            fontSize: "0.75rem", fontWeight: 700, cursor: exportando ? "wait" : "pointer",
            opacity: exportando && exportando !== "imagem" ? 0.5 : 1,
          }}
        >
          🖼️ {exportando === "imagem" ? s.downloadImageLoading : s.downloadImage}
        </button>
      </div>

      {referencePort && (
        <div style={{
          padding: "0.5rem 1.5rem",
          background: "rgba(59,130,246,0.05)",
          borderBottom: "1px solid rgba(255,255,255,0.04)",
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
        }}>
          <span style={{ fontSize: "0.9rem" }}>ℹ️</span>
          <p style={{ margin: 0, fontSize: "0.75rem", color: "#94a3b8", fontWeight: 500 }}>
            {lang === 'en' ? (
              <>
                Data from the reference station of{' '}
                <a
                  href={`/mare/${getStateSlug(PORTS.find(p => p.slug === referencePort.slug)?.state || "sp")}/${referencePort.slug}`}
                  style={{ color: "#60a5fa", textDecoration: "underline", textUnderlineOffset: "3px" }}
                >
                  {referencePort.name}
                </a>{' '}
                (~{referencePort.distanceKm} km); there may be small differences in time and height compared to the exact beach location.
              </>
            ) : (
              <>
                Dados da estação de referência de{' '}
                <a
                  href={`/mare/${getStateSlug(PORTS.find(p => p.slug === referencePort.slug)?.state || "sp")}/${referencePort.slug}`}
                  style={{ color: "#60a5fa", textDecoration: "underline", textUnderlineOffset: "3px" }}
                >
                  {referencePort.name}
                </a>{' '}
                (~{referencePort.distanceKm} km); pode haver pequena diferença de horário e altura em relação ao ponto exato da praia.
              </>
            )}
          </p>
        </div>
      )}

      {/* Table */}
      <div style={{ position: "relative" }}>
      <div ref={scrollRef} data-tabua-rolagem style={{ overflowX: "auto", overflowY: "auto", maxHeight: "75vh", WebkitOverflowScrolling: "touch" }}>
        <table className="tabua-mes" style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ position: "sticky", top: 0, zIndex: 10, background: "#0f172a", boxShadow: "0 2px 4px rgba(0,0,0,0.5)" }}>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <th className="tabua-dia" style={{ textAlign: "left", fontSize: "0.65rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", position: "sticky", left: 0, background: "#0f172a", zIndex: 11 }}>{s.day}</th>
              {[s.tide1, s.tide2, s.tide3, s.tide4].map(h => (
                <th key={h} className="tabua-mare" style={{ textAlign: "center", fontSize: "0.65rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>{h}</th>
              ))}
              <th style={{ padding: "0.65rem 0.5rem", textAlign: "center", fontSize: "0.65rem", fontWeight: 700, letterSpacing: "1.5px", color: "#64748b", textTransform: "uppercase", minWidth: "52px", borderLeft: "1px solid rgba(255,255,255,0.06)" }}>{s.coef}</th>
              <th style={{ padding: "0.65rem 0.5rem", textAlign: "center", fontSize: "0.65rem", fontWeight: 700, letterSpacing: "1.5px", color: "#64748b", textTransform: "uppercase", minWidth: "64px" }}>☀ {s.sunrise}</th>
              <th style={{ padding: "0.65rem 0.5rem", textAlign: "center", fontSize: "0.65rem", fontWeight: 700, letterSpacing: "1.5px", color: "#64748b", textTransform: "uppercase", minWidth: "64px" }}>🌅 {s.sunset}</th>
            </tr>
          </thead>
          <tbody>
            {semTabua && (
              <tr>
                <td colSpan={8} role="status" style={{ padding: "3rem 1rem", textAlign: "center", color: "#94a3b8", fontSize: "0.85rem" }}>
                  {erroTabua ? s.yearError : s.loadingYear}
                  {erroTabua && (
                    <button
                      onClick={() => setErroTabua(false)}
                      style={{
                        marginLeft: "0.75rem", background: "rgba(59,130,246,0.12)", border: "1px solid rgba(96,165,250,0.3)",
                        color: "#93c5fd", borderRadius: "999px", padding: "0.4rem 0.9rem", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer",
                      }}
                    >
                      {s.tryAgain}
                    </button>
                  )}
                </td>
              </tr>
            )}
            {!semTabua && rows.map((row) => {
              const isSunday = weekdays[0] === row.weekday;
              const isSaturday = weekdays[6] === row.weekday;
              const coefStyle = row.coef !== null ? coefColor(row.coef) : null;

              // Da 5ª maré em diante, outra linha dentro do mesmo dia (a tabela não alarga).
              const linhas = Math.max(1, Math.ceil(row.mares.length / 4));
              const fundoLinha = row.isToday
                ? "rgba(59,130,246,0.16)"
                : isSunday || isSaturday
                ? "rgba(255,255,255,0.015)"
                : "transparent";
              const celulaMare = (i: number) => {
                const tide = row.mares[i];
                if (!tide) return (
                  <td key={i} className="tabua-mare" style={{ textAlign: "center", color: "#334155", fontSize: "0.85rem" }}>{i < 4 ? "—" : ""}</td>
                );
                return (
                  <td key={i} className="tabua-mare" style={{ textAlign: "center", background: tide.alta ? "rgba(59,130,246,0.05)" : "rgba(251,146,60,0.05)" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1px" }}>
                      <span style={{ fontSize: "0.5rem", color: tide.alta ? "#60a5fa" : "#fb923c" }}>
                        {tide.alta ? "▲" : "▼"}
                        {i >= 4 && <span style={{ marginLeft: "4px", fontSize: "0.58rem", fontWeight: 700, color: "#64748b" }}>{lang === "en" ? `${i + 1}th` : `${i + 1}ª`}</span>}
                      </span>
                      <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "#f1f5f9", fontFamily: "var(--font-fira-code), monospace", fontVariantNumeric: "tabular-nums", letterSpacing: "0.3px" }}>{tide.hora}</span>
                      <span style={{ fontSize: "0.72rem", fontWeight: 600, color: tide.alta ? "#60a5fa" : "#fb923c", fontFamily: "var(--font-fira-code), monospace", fontVariantNumeric: "tabular-nums" }}>{tide.altura_m.toFixed(2)}m</span>
                    </div>
                  </td>
                );
              };

              return (
                <Fragment key={row.data}>
                <tr ref={row.isToday ? todayRowRef : undefined} style={{
                  borderBottom: linhas > 1 ? undefined : "1px solid rgba(255,255,255,0.04)",
                  background: fundoLinha,
                  transition: "background 0.15s",
                }}>
                  {/* Day cell */}
                  <td rowSpan={linhas} className="tabua-dia" style={{ position: "sticky", left: 0, background: row.isToday ? "rgba(30,50,100,0.95)" : "#0f172a", zIndex: 1, borderRight: "1px solid rgba(255,255,255,0.04)", boxShadow: row.isToday ? "inset 3px 0 0 #3b82f6" : undefined }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "36px" }}>
                      <div style={{
                        width: "30px", height: "30px", borderRadius: "50%",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        background: row.isToday ? "#3b82f6" : "transparent",
                        fontWeight: 700, fontSize: "0.95rem",
                        fontFamily: "var(--font-fira-code), monospace",
                        color: row.isToday ? "#fff" : isSunday ? "#fb923c" : "#e2e8f0",
                      }}>{row.dia}</div>
                      <span style={{ fontSize: "0.6rem", fontWeight: 600, color: row.isToday ? "#93c5fd" : "#475569", textTransform: "uppercase", letterSpacing: "0.5px", marginTop: "1px" }}>{row.weekday}</span>
                      {row.isToday && <div style={{ width: "4px", height: "4px", borderRadius: "50%", background: "#60a5fa", marginTop: "2px" }} />}
                    </div>
                  </td>

                  {[0, 1, 2, 3].map(i => celulaMare(i))}

                  {/* Coef */}
                  <td rowSpan={linhas} style={{ padding: "0.5rem 0.4rem", textAlign: "center", borderLeft: "1px solid rgba(255,255,255,0.04)" }}>
                    {row.coef !== null && coefStyle ? (
                      <span style={{
                        display: "inline-block", fontSize: "0.78rem", fontWeight: 800,
                        padding: "0.15rem 0.4rem", borderRadius: "20px",
                        color: coefStyle.text, background: coefStyle.bg,
                        border: `1px solid ${coefStyle.text}33`,
                        fontFamily: "var(--font-fira-code), monospace",
                        fontVariantNumeric: "tabular-nums",
                      }}>{row.coef}</span>
                    ) : <span style={{ color: "#334155" }}>—</span>}
                  </td>

                  {/* Sunrise */}
                  <td rowSpan={linhas} style={{ padding: "0.5rem 0.4rem", textAlign: "center", background: "rgba(251,191,36,0.03)" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1px" }}>
                      <span style={{ fontSize: "0.65rem" }}>☀</span>
                      <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#fcd34d", fontFamily: "var(--font-fira-code), monospace", fontVariantNumeric: "tabular-nums" }}>{row.sunrise}</span>
                    </div>
                  </td>

                  {/* Sunset */}
                  <td rowSpan={linhas} style={{ padding: "0.5rem 0.4rem", textAlign: "center", background: "rgba(251,191,36,0.03)" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1px" }}>
                      <span style={{ fontSize: "0.65rem" }}>🌅</span>
                      <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#fb923c", fontFamily: "var(--font-fira-code), monospace", fontVariantNumeric: "tabular-nums" }}>{row.sunset}</span>
                    </div>
                  </td>
                </tr>
                {Array.from({ length: linhas - 1 }, (_, k) => (
                  <tr key={k} style={{ borderBottom: k === linhas - 2 ? "1px solid rgba(255,255,255,0.04)" : undefined, background: fundoLinha }}>
                    {[0, 1, 2, 3].map(i => celulaMare((k + 1) * 4 + i))}
                  </tr>
                ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
        <div data-html2canvas-ignore="true" aria-hidden="true" className="tabua-dica">›</div>
      </div>

      {/* Footer */}
      <div style={{ padding: "0.65rem 1rem", borderTop: "1px solid rgba(255,255,255,0.04)", background: "rgba(0,0,0,0.2)", textAlign: "center", fontSize: "0.65rem", color: "#475569", letterSpacing: "0.3px" }}>
        {s.sourceFooter(portName)}
      </div>
    </div>
  );
}
