import { useState } from "react";
import type { Config } from "../lib/types";

type Props = {
  onStart: (cfg: Config) => void;
};

/**
 * Chave de exemplo do modo demo. Não é uma credencial real — só tem cara de
 * service-account token do Grafana (glsa_...). Ativa a base fake do portfólio.
 * IMPORTANTE: mantenha igual ao DEMO_API_KEY em api/report.ts.
 */
const DEMO_API_KEY = "glsa_DEMOpr0j3ctP0rtf0li0_2k26xZqVn7sT8a3f9c21";

export function Setup({ onStart }: Props) {
  const [apiKey, setApiKey] = useState("");
  const [date, setDate] = useState("");
  const [clientId, setClientId] = useState("");
  const [copy, setCopy] = useState("");
  const [interval, setInterval] = useState(30);

  const handleStart = () => {
    const key = apiKey.trim();
    if (!key) {
      alert("Informe a API Key.");
      return;
    }
    onStart({
      apiKey: key,
      date,
      clientId: clientId.trim(),
      copy: copy.trim(),
      interval: interval || 30,
    });
  };

  return (
    <div id="setup">
      <div className="card">
        <h1>SMS Monitor</h1>
        <p>Configure abaixo para iniciar o monitoramento em tempo real.</p>

        <div className="field">
          <label>API Key do Grafana</label>
          <input
            type="password"
            placeholder="glsa_..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
          <div
            onClick={() => setApiKey(DEMO_API_KEY)}
            title="Clique para preencher e testar com dados de demonstração"
            style={{
              marginTop: 6,
              fontSize: 11,
              fontFamily: "var(--mono)",
              color: "var(--tx3)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              flexWrap: "wrap",
              lineHeight: 1.5,
            }}
          >
            <span
              style={{
                fontFamily: "inherit",
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: ".5px",
                color: "var(--blue)",
                border: "1px solid var(--blue)",
                borderRadius: 4,
                padding: "1px 5px",
                textTransform: "uppercase",
              }}
            >
              demo
            </span>
            <span style={{ color: "var(--tx2)" }}>chave de exemplo:</span>
            <code style={{ color: "var(--blue)", wordBreak: "break-all" }}>
              {DEMO_API_KEY}
            </code>
            <span style={{ color: "var(--tx3)" }}>(clique para usar)</span>
          </div>
        </div>

        <div className="field">
          <label>Data (vazio = hoje)</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="field">
          <label>ID Cliente (opcional)</label>
          <input
            type="text"
            placeholder="ex: demo-101"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Filtro por copy</label>
          <input
            type="text"
            placeholder="ex: LOJADELIA"
            value={copy}
            onChange={(e) => setCopy(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Intervalo</label>
          <select
            value={interval}
            onChange={(e) => setInterval(parseInt(e.target.value, 10))}
          >
            <option value="10">10 segundos</option>
            <option value="30">30 segundos</option>
            <option value="60">1 minuto</option>
          </select>
        </div>

        <button className="btn-prim" onClick={handleStart}>
          Iniciar monitoramento
        </button>
      </div>
    </div>
  );
}
