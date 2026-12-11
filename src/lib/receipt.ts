import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { formatMT } from "@/lib/format";
import { STATUS_LABEL, type OrderStatusValue } from "@/lib/order-status";

export type ReceiptData = {
  referencia: string;
  pagoEm: Date;
  status: OrderStatusValue;
  cliente: { nome: string; email: string; telefone: string };
  telefoneMpesa: string;
  entrega: { metodo: "DOMICILIO" | "LEVANTAMENTO"; local: string };
  itens: { nome: string; tamanho: string; cor: string; quantidade: number; preco: number }[];
  subtotal: number;
  desconto: number;
  codigoDesconto: string | null;
  total: number;
  lojaWhatsapp: string | null;
};

const INK = rgb(0.04, 0.04, 0.04);
const MUTED = rgb(0.4, 0.4, 0.4);
const LINE = rgb(0.85, 0.85, 0.85);
const PAGE_W = 595;
const PAGE_H = 842;
const M = 48; // margem

/** O PDF usa a fonte Helvetica (WinAnsi): troca caracteres que ela nao consegue desenhar. */
const safe = (s: string) => s.replace(/[\r\n\t]+/g, " ").replace(/[^\x20-\x7E\xA0-\xFF]/g, "?");

const dateFmt = new Intl.DateTimeFormat("pt-PT", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Maputo" });

/** 84 123 4567 -> 84 *** **67 (so mostra o inicio e o fim). */
function maskPhone(p: string) {
  const d = p.replace(/\D/g, "");
  return d.length >= 6 ? `${d.slice(0, 2)}*****${d.slice(-2)}` : "*****";
}

function fit(font: PDFFont, text: string, size: number, maxWidth: number) {
  let t = safe(text);
  if (font.widthOfTextAtSize(t, size) <= maxWidth) return t;
  while (t.length > 1 && font.widthOfTextAtSize(`${t}...`, size) > maxWidth) t = t.slice(0, -1);
  return `${t}...`;
}

function wrap(font: PDFFont, text: string, size: number, maxWidth: number): string[] {
  const words = safe(text).split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) cur = next;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

async function loadLogo(doc: PDFDocument) {
  try {
    const bytes = await readFile(path.join(process.cwd(), "public", "logo-kzn.png"));
    return await doc.embedPng(bytes);
  } catch {
    return null; // sem logo, usa o texto "KZN"
  }
}

export async function buildReceiptPdf(r: ReceiptData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Recibo ${r.referencia}`);
  doc.setAuthor("KZN Shop");
  doc.setCreator("KZN Shop");

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logo = await loadLogo(doc);

  let page: PDFPage = doc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - M;

  const text = (t: string, x: number, yy: number, size = 10, f = font, color = INK) =>
    page.drawText(safe(t), { x, y: yy, size, font: f, color });
  const right = (t: string, xRight: number, yy: number, size = 10, f = font, color = INK) =>
    page.drawText(safe(t), { x: xRight - f.widthOfTextAtSize(safe(t), size), y: yy, size, font: f, color });
  const rule = (yy: number) => page.drawLine({ start: { x: M, y: yy }, end: { x: PAGE_W - M, y: yy }, thickness: 0.7, color: LINE });

  // ---- Cabecalho ----
  if (logo) {
    const h = 44;
    const w = (logo.width / logo.height) * h;
    page.drawImage(logo, { x: M, y: y - h, width: w, height: h });
  } else {
    text("KZN", M, y - 30, 32, bold);
  }
  right("RECIBO", PAGE_W - M, y - 18, 20, bold);
  right(`N.º ${r.referencia}`, PAGE_W - M, y - 36, 10, font, MUTED);
  y -= 64;
  rule(y);
  y -= 24;

  // ---- Estado e data ----
  text("Estado", M, y, 8, bold, MUTED);
  text(STATUS_LABEL[r.status].toUpperCase(), M, y - 14, 11, bold);
  text("Data do pagamento", 230, y, 8, bold, MUTED);
  text(dateFmt.format(r.pagoEm), 230, y - 14, 11);
  text("Forma de pagamento", 410, y, 8, bold, MUTED);
  text(`M-Pesa ${maskPhone(r.telefoneMpesa)}`, 410, y - 14, 11);
  y -= 46;

  // ---- Cliente e entrega ----
  const colW = (PAGE_W - 2 * M - 24) / 2;
  text("CLIENTE", M, y, 8, bold, MUTED);
  text("ENTREGA", M + colW + 24, y, 8, bold, MUTED);
  y -= 14;
  let yl = y;
  for (const l of [r.cliente.nome, r.cliente.email, `Tel. ${r.cliente.telefone}`]) {
    text(fit(font, l, 10, colW), M, yl, 10);
    yl -= 14;
  }
  let yr = y;
  const entregaLines = r.entrega.metodo === "DOMICILIO" ? ["Entrega ao domicílio", ...wrap(font, r.entrega.local, 10, colW)] : ["Levantamento", "Local combinado por telefone"];
  for (const l of entregaLines.slice(0, 5)) {
    text(l, M + colW + 24, yr, 10);
    yr -= 14;
  }
  y = Math.min(yl, yr) - 14;

  // ---- Tabela de itens ----
  const xQtd = 340;
  const xUnit = 440;
  const xTotal = PAGE_W - M;
  const header = () => {
    rule(y + 10);
    text("PRODUTO", M, y - 4, 8, bold, MUTED);
    right("QTD", xQtd + 20, y - 4, 8, bold, MUTED);
    right("PREÇO", xUnit + 30, y - 4, 8, bold, MUTED);
    right("TOTAL", xTotal, y - 4, 8, bold, MUTED);
    y -= 14;
    rule(y + 4);
    y -= 12;
  };
  header();

  for (const i of r.itens) {
    if (y < M + 160) {
      page = doc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - M;
      header();
    }
    text(fit(bold, i.nome, 10, xQtd - M - 30), M, y, 10, bold);
    text(fit(font, `Tamanho ${i.tamanho} - ${i.cor}`, 8.5, xQtd - M - 30), M, y - 12, 8.5, font, MUTED);
    right(String(i.quantidade), xQtd + 20, y, 10);
    right(formatMT(i.preco), xUnit + 30, y, 10);
    right(formatMT(i.preco * i.quantidade), xTotal, y, 10, bold);
    y -= 34;
    rule(y + 14);
  }

  // ---- Totais ----
  if (y < M + 190) {
    page = doc.addPage([PAGE_W, PAGE_H]);
    y = PAGE_H - M;
  }
  y -= 8;
  const labelX = 360;
  text("Subtotal", labelX, y, 10, font, MUTED);
  right(formatMT(r.subtotal), xTotal, y, 10);
  y -= 16;
  if (r.desconto > 0) {
    text(`Desconto${r.codigoDesconto ? ` (${r.codigoDesconto})` : ""}`, labelX, y, 10, font, MUTED);
    right(`- ${formatMT(r.desconto)}`, xTotal, y, 10);
    y -= 16;
  }
  text("Entrega", labelX, y, 10, font, MUTED);
  right("a combinar", xTotal, y, 10, font, MUTED);
  y -= 10;
  page.drawLine({ start: { x: labelX, y }, end: { x: xTotal, y }, thickness: 0.7, color: INK });
  y -= 22;
  text("TOTAL PAGO", labelX, y, 11, bold);
  right(formatMT(r.total), xTotal, y, 16, bold);
  y -= 40;

  // ---- Rodape ----
  const foot = [
    "Obrigado pela sua compra!",
    r.lojaWhatsapp ? `Dúvidas? WhatsApp +${r.lojaWhatsapp}` : null,
    "Este documento é um comprovativo de pagamento e não tem valor fiscal.",
  ].filter(Boolean) as string[];
  rule(M + 44);
  foot.forEach((l, idx) => text(l, M, M + 28 - idx * 12, idx === 0 ? 10 : 8.5, idx === 0 ? bold : font, idx === 0 ? INK : MUTED));

  return doc.save();
}
