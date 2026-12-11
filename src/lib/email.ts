import { Resend } from "resend";

// Na Vercel os valores sao literais: aspas coladas por engano tornariam o remetente invalido.
const FROM = (process.env.EMAIL_FROM ?? "").trim().replace(/^["']+|["']+$/g, "") || "KZN Shop <no-reply@mozhost.shop>";

export async function sendVerificationEmail(to: string, name: string, code: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY em falta.");
    console.log(`[dev] Codigo de verificacao para ${to}: ${code}`);
    return;
  }
  const { error } = await new Resend(key).emails.send({
    from: FROM,
    to,
    subject: `${code} é o seu código KZN Shop`,
    html: `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto">
      <h2>KZN Shop</h2>
      <p>Olá ${escapeHtml(name)}, use o código abaixo para verificar o seu e-mail:</p>
      <p style="font-size:32px;letter-spacing:8px;font-weight:bold">${code}</p>
      <p>O código expira em 10 minutos. Se não pediu isto, ignore este e-mail.</p>
    </div>`,
    text: `O seu código KZN Shop é ${code}. Expira em 10 minutos.`,
  });
  if (error) throw new Error(`Falha ao enviar e-mail: ${error.message}`);
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function send(to: string | string[], subject: string, html: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY em falta.");
    console.log(`[dev] E-mail para ${Array.isArray(to) ? to.join(", ") : to}: ${subject}\n${text}`);
    return;
  }
  const { error } = await new Resend(key).emails.send({ from: FROM, to, subject, html, text });
  if (error) throw new Error(`Falha ao enviar e-mail: ${error.message}`);
}

export const shell = (body: string) =>
  `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#111"><h2 style="letter-spacing:-0.02em">KZN</h2>${body}<p style="color:#666;font-size:12px;margin-top:32px">KZN Shop</p></div>`;

export async function sendRefundApprovedEmail(to: string, name: string, o: { referencia: string; total: string; transacao: string }) {
  const subject = `Reembolso aprovado, pedido ${o.referencia}`;
  const html = shell(`
    <p>Olá ${escapeHtml(name)},</p>
    <p>O seu pedido de reembolso do pedido <strong>${escapeHtml(o.referencia)}</strong> foi <strong>aprovado</strong>.</p>
    <p>Valor reembolsado: <strong>${escapeHtml(o.total)}</strong>, enviado por M-Pesa.</p>
    <p>ID da transação M-Pesa (comprovativo): <strong style="font-size:16px">${escapeHtml(o.transacao)}</strong></p>
    <p>Se não receber o valor, responda a este e-mail com o ID acima.</p>`);
  const text = `O seu reembolso do pedido ${o.referencia} foi aprovado. Valor: ${o.total}. ID da transação M-Pesa: ${o.transacao}.`;
  await send(to, subject, html, text);
}

export async function sendRefundRejectedEmail(to: string, name: string, o: { referencia: string; motivo: string }) {
  const subject = `Pedido de reembolso recusado, pedido ${o.referencia}`;
  const html = shell(`
    <p>Olá ${escapeHtml(name)},</p>
    <p>Analisámos o seu pedido de reembolso do pedido <strong>${escapeHtml(o.referencia)}</strong> e, infelizmente, não foi aprovado.</p>
    <p><strong>Motivo:</strong></p>
    <p style="white-space:pre-line;border-left:3px solid #111;padding-left:12px">${escapeHtml(o.motivo)}</p>
    <p>Se tiver dúvidas, responda a este e-mail.</p>`);
  const text = `O seu pedido de reembolso do pedido ${o.referencia} foi recusado. Motivo: ${o.motivo}`;
  await send(to, subject, html, text);
}