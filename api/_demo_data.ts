/**
 * _demo_data.ts — base de dados FAKE pro modo demo (portfólio).
 *
 * Gera um ReportData completo e coerente SEM tocar no Grafana, no Redis nem
 * no Infinity. Serve pra publicar o projeto num portfólio público: qualquer
 * pessoa consegue ver o dashboard funcionando sem credenciais reais e sem
 * expor dado de cliente.
 *
 * Como ligar: ver api/report.ts (branch de demo) — ativa com a API key
 * literal "DEMO" ou com a env var DEMO_MODE=1.
 *
 * --------------------------------------------------------------------------
 * RELAÇÃO COPY ↔ AMOSTRAS (o coração da demo)
 * --------------------------------------------------------------------------
 * Cada "copy" é uma linha em `redis_rows` (campo `message` = texto da copy).
 * Cada "amostra" é um número que falhou, em `errors_raw`. O front (MsgModal)
 * liga os dois casando o texto da copy com o campo `message` da falha — por
 * isso, aqui, toda falha carrega o texto EXATO da copy a que pertence. Clicar
 * numa copy na tabela "Mensagens" abre o modal com os números daquela copy.
 *
 * Os dados são determinísticos por data (mesma data ⇒ mesmo dataset, bom pra
 * screenshots), com um leve "respiro ao vivo" só quando a data é hoje.
 */

import type { ReportData } from "./report.js";

type Row = Record<string, unknown>;

// ── RNG determinístico (mulberry32) ────────────────────────────────────────
function seedFromString(s: string): number {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Catálogo de copies fictícias (marcas inventadas) ────────────────────────
type CopyDef = { copy: string; clientId: string; gateway: "sinch" | "pontal" };

const COPIES: CopyDef[] = [
  { copy: "LOJADELIA: Black Friday chegou! 50% OFF em tudo + frete gratis. So hoje: lja.co/bf", clientId: "demo-101", gateway: "sinch" },
  { copy: "BANCOPLIN: Seu limite foi aumentado para R$ 3.500. Ative agora no app: bpl.in/limite", clientId: "demo-102", gateway: "sinch" },
  { copy: "FARMAVIDA: Sua receita esta pronta para retirada ate 30/05. Duvidas? Responda AJUDA", clientId: "demo-103", gateway: "pontal" },
  { copy: "TURBONET: Sua fatura vence amanha. Pague via PIX e ganhe 10% off na proxima: tnet.app/pix", clientId: "demo-104", gateway: "pontal" },
  { copy: "ACADEMIAFIT: Matricula com taxa ZERO ate sexta! Garanta a sua: fit.gym/promo", clientId: "demo-105", gateway: "sinch" },
  { copy: "PIZZAEXPRESS: Combo 2 pizzas grandes + refri 2L por R$ 59,90 so hoje. Peca: pzz.app", clientId: "demo-101", gateway: "pontal" },
  { copy: "EDUSMART: Suas aulas comecam segunda. Confirme presenca no portal: edu.smart/login", clientId: "demo-106", gateway: "sinch" },
  { copy: "MODACERTA: Voce esqueceu itens no carrinho! Finalize com 15% off: mc.shop/cart", clientId: "demo-102", gateway: "pontal" },
];

// Códigos de erro que EXISTEM nas tabelas (sinch-codes.ts / pontal-codes.ts).
// "temp" alimenta o KPI "Indisponíveis"; "invalid" alimenta o KPI "Inválidos".
const SINCH_ERR = [
  { code: 40, kind: "temp" },    // System congestion (Temporary)
  { code: 15, kind: "other" },   // Screening block (Permanent)
  { code: 16, kind: "other" },   // Terminating IMSI blocked
  { code: 10, kind: "other" },   // Unsupported type of number
  { code: 11, kind: "temp" },    // Message not delivered (Temporary)
] as const;

const PONTAL_ERR = [
  { code: 19, kind: "temp" },    // Recência — frequency cap (Temporary)
  { code: 12, kind: "temp" },    // Message not delivered (Temporary)
  { code: 100, kind: "invalid" },// Número inválido (Permanent)
  { code: 103, kind: "invalid" },// DDD inválido (Permanent)
  { code: 7, kind: "other" },    // Blocked
  { code: 11, kind: "other" },   // No credit
] as const;

const CATEGORIA: Record<string, string> = {
  temp: "Temporário · retentável",
  invalid: "Permanente · número inválido",
  other: "Permanente · descartar",
};

// ── Helpers ─────────────────────────────────────────────────────────────────
function fakePhone(rnd: () => number): string {
  const ddds = [11, 21, 31, 41, 47, 51, 61, 71, 81, 85];
  const ddd = ddds[Math.floor(rnd() * ddds.length)];
  const num = Math.floor(rnd() * 90000000) + 10000000; // 8 dígitos
  return `55${ddd}9${num}`;
}

function isoAt(dateStr: string, hour: number, min: number, sec = 0): string {
  // Monta um ISO local "naive" estável (sem depender do fuso do servidor).
  const p = (n: number) => String(n).padStart(2, "0");
  return `${dateStr}T${p(hour)}:${p(min)}:${p(sec)}`;
}

function sortDesc(obj: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.entries(obj).sort((a, b) => b[1] - a[1]));
}

// ── Geração da base completa ─────────────────────────────────────────────────
function buildFull(dateStr: string, isToday: boolean): {
  redisRows: Row[];
  errors: Row[];
  liveRows: Row[];
} {
  const rnd = mulberry32(seedFromString(dateStr));

  // "Respiro ao vivo": só hoje, um empurrãozinho que muda a cada ~30s.
  const liveBump = isToday ? Math.floor(Date.now() / 30000) % 37 : 0;

  const redisRows: Row[] = [];
  const errors: Row[] = [];

  COPIES.forEach((c, i) => {
    // Volumes plausíveis e estáveis por copy.
    const base = 800 + Math.floor(rnd() * 5200); // 800..6000
    const total = base + (isToday ? liveBump * 3 : 0);
    const rate = 0.72 + rnd() * 0.24; // 72%..96%
    const delivered = Math.min(total, Math.round(total * rate) + (isToday ? liveBump : 0));

    // Quantas amostras de falha gerar pra essa copy (entre 3 e 8).
    const nFail = 3 + Math.floor(rnd() * 6);
    const errPool = c.gateway === "sinch" ? SINCH_ERR : PONTAL_ERR;

    let unreachable = 0;
    let invalid = 0;

    // _first_seen escalonado: copy 0 vista primeiro, e assim por diante.
    const seenHour = 8 + Math.floor(i * 1.5);
    const firstSeen = isoAt(dateStr, Math.min(seenHour, 21), Math.floor(rnd() * 60));

    for (let f = 0; f < nFail; f++) {
      const e = errPool[Math.floor(rnd() * errPool.length)]!;
      if (e.kind === "temp") unreachable++;
      else if (e.kind === "invalid") invalid++;

      const hh = 8 + Math.floor(rnd() * 13);
      const mm = Math.floor(rnd() * 60);
      const ss = Math.floor(rnd() * 60);

      errors.push({
        phone: fakePhone(rnd),
        client_id: c.clientId,
        gateway: c.gateway,
        error_code: e.code,
        occurred_at: isoAt(dateStr, hh, mm, ss),
        // >>> elo com a copy: o MsgModal casa por este campo <<<
        message: c.copy,
        categoria: CATEGORIA[e.kind],
      });
    }

    const uuid = `msg_${dateStr.replace(/-/g, "")}_${1000 + i}`;
    redisRows.push({
      uuid,
      _campo: uuid,
      client_id: c.clientId,
      gateway: c.gateway,
      message: c.copy,
      total,
      queued: total,
      delivered,
      success: delivered,
      unreachable,
      invalid_number: invalid,
      last_update: isoAt(dateStr, 21, 30, 0),
      _first_seen: firstSeen,
    });
  });

  // live_rows: visão "ao vivo" agregada por cliente (só faz sentido hoje).
  const liveRows: Row[] = [];
  if (isToday) {
    const byClient = new Map<string, { total: number; success: number }>();
    for (const r of redisRows) {
      const ck = String(r.client_id);
      const acc = byClient.get(ck) ?? { total: 0, success: 0 };
      acc.total += Number(r.total) || 0;
      acc.success += Number(r.success) || 0;
      byClient.set(ck, acc);
    }
    for (const [ck, v] of byClient) {
      const taxa = v.total > 0 ? Math.round((v.success / v.total) * 1000) / 10 : 0;
      liveRows.push({
        client_id: ck,
        channel_type: "sms",
        total: v.total,
        success: v.success,
        taxa,
      });
    }
  }

  return { redisRows, errors, liveRows };
}

// ── Agrega (replicando a lógica de totais do report.ts) ──────────────────────
function aggregate(
  dateStr: string,
  isToday: boolean,
  ck: string,
  redisRows: Row[],
  errors: Row[],
  liveRows: Row[]
): ReportData {
  const toInt = (v: unknown) => {
    const n = parseFloat(String(v ?? 0).replace(",", "."));
    return isNaN(n) ? 0 : Math.trunc(n);
  };

  const sent = redisRows.reduce((a, r) => a + toInt(r.total ?? r.queued), 0);
  const recv = redisRows.reduce((a, r) => a + toInt(r.delivered ?? r.success), 0);
  const rate = sent > 0 ? Math.round((recv / sent) * 1000) / 10 : null;

  const errByCode: Record<string, number> = {};
  const errByGw: Record<string, number> = {};
  for (const e of errors) {
    const code = String(e.error_code ?? e.code ?? "?");
    const gw = String(e.gateway ?? "?");
    errByCode[code] = (errByCode[code] ?? 0) + 1;
    errByGw[gw] = (errByGw[gw] ?? 0) + 1;
  }

  const updatedAt = new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  return {
    date: dateStr,
    is_today: isToday,
    client_key: ck,
    agg_stats: {},
    redis_rows: redisRows,
    live_rows: liveRows,
    errors_raw: errors,
    total_sent: sent,
    total_recv: recv,
    delivery_rate: rate,
    totals_source: redisRows.length ? "demo-redis-rows" : "none",
    total_errors: errors.length,
    err_by_code: sortDesc(errByCode),
    err_by_gw: sortDesc(errByGw),
    updated_at: updatedAt,
  };
}

/**
 * Monta o ReportData fake completo, respeitando os mesmos filtros do
 * endpoint real: data, client_id e substring de copy.
 */
export function buildDemoReport(
  dateStrIn: string,
  clientId: string,
  copyFilter: string
): ReportData {
  const today = new Date().toISOString().slice(0, 10);
  const dateStr = dateStrIn || today;
  const ck = (clientId || "").trim() || "all";
  const isToday = dateStr === today;

  let { redisRows, errors, liveRows } = buildFull(dateStr, isToday);

  // Filtro por client_id
  if (ck !== "all") {
    redisRows = redisRows.filter((r) => String(r.client_id ?? "") === ck);
    errors = errors.filter((e) => String(e.client_id ?? "") === ck);
    liveRows = liveRows.filter((r) => String(r.client_id ?? "") === ck);
  }

  // Filtro por copy (substring, case-insensitive em qualquer campo)
  const copyLow = copyFilter ? copyFilter.toLowerCase().trim() : "";
  if (copyLow) {
    const match = (item: Row) =>
      Object.values(item).some((v) => String(v).toLowerCase().includes(copyLow));
    redisRows = redisRows.filter(match);
    errors = errors.filter(match);
    liveRows = liveRows.filter(match);
  }

  return aggregate(dateStr, isToday, ck, redisRows, errors, liveRows);
}
