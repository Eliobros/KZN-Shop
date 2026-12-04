import { db } from "@/lib/db";
import { escapeHtml, send, shell } from "@/lib/email";
import { formatMT } from "@/lib/format";

const dateFmt = new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Maputo" });

const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

/** ADMIN_NOTIFY_EMAIL aceita um ou varios e-mails separados por virgula ou ponto e virgula. */
function recipients(): string[] {
  return (process.env.ADMIN_NOTIFY_EMAIL ?? "")
    .split(/[,;]/)
    .map((s) => s.trim())
    .filter((s) => EMAIL_RE.test(s));
}

function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

const row = (label: string, value: string) =>
  `<tr><td style="padding:4px 12px 4px 0;color:#666;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td><td style="padding:4px 0">${value}</td></tr>`;

const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="background:#0a0a0a;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold;display:inline-block">${escapeHtml(label)}</a></p>`;

async function loadOrder(orderId: string) {
  return db.order.findUnique({ where: { id: orderId }, include: { items: true, user: { select: { email: true } } } });
}

type FullOrder = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;

function orderSummary(o: FullOrder) {
  const items = o.items
    .map((i) => `<li>${i.quantidade}× ${escapeHtml(i.nome)} <span style="color:#666">(${escapeHtml(i.tamanho)}, ${escapeHtml(i.cor)})</span> — ${formatMT(i.preco * i.quantidade)}</li>`)
    .join("");

  const entrega =
    o.metodoEntrega === "DOMICILIO"
      ? [escapeHtml(o.provincia), escapeHtml(o.cidade)].filter(Boolean).join(", ") +
        `<br>${escapeHtml(o.referencePoint ?? o.endereco).replace(/\n/g, "<br>")}` +
        (o.latitude != null && o.longitude != null
          ? `<br><a href="https://www.google.com/maps/dir/?api=1&destination=${o.latitude},${o.longitude}">Seguir rota no mapa</a>`
          : "")
      : "Levantamento (local a combinar)";

  const html = `<table style="border-collapse:collapse;font-size:14px">
    ${row("Pedido", `<strong>${escapeHtml(o.referenciaPagamento)}</strong>`)}
    ${row("Data", escapeHtml(dateFmt.format(o.createdAt)))}
    ${row("Cliente", `${escapeHtml(o.nomeCliente)}<br>${escapeHtml(o.user.email)}`)}
    ${row("Telefone", escapeHtml(o.telefone) + (o.telefoneMpesa !== o.telefone ? `<br>M-Pesa: ${escapeHtml(o.telefoneMpesa)}` : ""))}
    ${row("Entrega", entrega)}
    ${row("Total", `<strong>${formatMT(o.total)}</strong>` + (o.desconto > 0 ? `<br><span style="color:#666">Desconto ${escapeHtml(o.codigoDesconto ?? "")}: −${formatMT(o.desconto)}</span>` : ""))}
  </table>
  <p style="margin:16px 0 4px;font-weight:bold">Itens</p>
  <ul style="margin:0;padding-left:18px;font-size:14px">${items}</ul>`;

  const text =
    `Pedido ${o.referenciaPagamento}\nCliente: ${o.nomeCliente} (${o.user.email}), tel. ${o.telefone}\n` +
    `Entrega: ${o.metodoEntrega === "DOMICILIO" ? [o.provincia, o.cidade, o.referencePoint ?? o.endereco].filter(Boolean).join(", ") : "Levantamento"}\n` +
    o.items.map((i) => `- ${i.quantidade}x ${i.nome} (${i.tamanho}, ${i.cor})`).join("\n") +
    `\nTotal: ${formatMT(o.total)}`;

  return { html, text };
}

/** Avisa o admin de que um pedido acabou de ser pago. Nunca lanca: uma falha de e-mail nao pode afetar o pagamento. */
export async function notifyAdminOrderPaid(orderId: string) {
  try {
    const to = recipients();
    if (to.length === 0) return;
    const o = await loadOrder(orderId);
    if (!o) return;
    const link = `${siteUrl()}/admin/pedidos`;
    const { html, text } = orderSummary(o);
    await send(
      to,
      `Novo pedido pago ${o.referenciaPagamento} · ${formatMT(o.total)}`,
      shell(`<h3 style="margin:0 0 16px">Novo pedido pago</h3>${html}${button(link, "Abrir pedidos no admin")}`),
      `Novo pedido pago.\n\n${text}\n\nAdmin: ${link}`,
    );
  } catch (e) {
    console.error("[admin-notify] falha ao avisar pedido pago", e);
  }
}

/** Avisa o admin de que um cliente pediu reembolso. Nunca lanca. */
export async function notifyAdminRefundRequested(orderId: string) {
  try {
    const to = recipients();
    if (to.length === 0) return;
    const o = await loadOrder(orderId);
    if (!o) return;
    const link = `${siteUrl()}/admin/pedidos?filtro=reembolsos`;
    const { html, text } = orderSummary(o);

    const proofs = [...o.refundProofPhotos.map((u, i) => ({ label: `Foto ${i + 1}`, url: u })), ...(o.refundProofVideo ? [{ label: "Vídeo", url: o.refundProofVideo }] : [])];
    const proofHtml = proofs.map((p) => `<a href="${escapeHtml(p.url)}">${escapeHtml(p.label)}</a>`).join(" · ");

    await send(
      to,
      `Pedido de reembolso ${o.referenciaPagamento} · ${formatMT(o.total)}`,
      shell(`
        <h3 style="margin:0 0 16px">Pedido de reembolso</h3>
        <p style="margin:0 0 4px;font-weight:bold">Motivo do cliente</p>
        <p style="white-space:pre-line;border-left:3px solid #0a0a0a;padding-left:12px;margin:0 0 8px">${escapeHtml(o.refundReason ?? "")}</p>
        <p style="margin:0 0 16px;font-size:14px">Provas: ${proofHtml || "—"}</p>
        ${html}
        ${button(link, "Analisar reembolso no admin")}`),
      `Pedido de reembolso.\n\nMotivo: ${o.refundReason ?? ""}\nProvas: ${proofs.map((p) => p.url).join(" ")}\n\n${text}\n\nAdmin: ${link}`,
    );
  } catch (e) {
    console.error("[admin-notify] falha ao avisar reembolso", e);
  }
}
