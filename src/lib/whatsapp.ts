import { formatMT } from "@/lib/format";

/** Aceita so digitos (formato internacional sem +, ex.: 258840000000). Devolve null se invalido. */
export function normalizeWhatsappNumber(raw: string | undefined | null): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  return /^\d{9,15}$/.test(digits) ? digits : null;
}

export const whatsappUrl = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

export type WhatsappOrder = {
  referencia: string;
  total: number;
  nomeCliente: string;
  telefone: string;
  metodoEntrega: "DOMICILIO" | "LEVANTAMENTO";
  referencePoint: string | null;
  latitude: number | null;
  longitude: number | null;
  items: { nome: string; tamanho: string; cor: string; quantidade: number }[];
};

export function buildOrderWhatsappMessage(o: WhatsappOrder): string {
  const lines = [
    "*Pedido KZN Shop (pago)*",
    `Referência: ${o.referencia}`,
    "",
    "*Produtos*",
    ...o.items.map((i) => `- ${i.quantidade}x ${i.nome} (${i.tamanho}, ${i.cor})`),
    "",
    `*Total pago:* ${formatMT(o.total)}`,
    "",
    `*Cliente:* ${o.nomeCliente}`,
    `*Telefone:* ${o.telefone}`,
  ];

  if (o.metodoEntrega === "DOMICILIO") {
    lines.push("*Entrega:* ao domicílio");
    if (o.referencePoint) lines.push(`*Bairro / ponto de referência:* ${o.referencePoint}`);
    if (o.latitude != null && o.longitude != null) {
      lines.push(`*Localização:* https://www.google.com/maps/dir/?api=1&destination=${o.latitude},${o.longitude}`);
    }
  } else {
    lines.push("*Entrega:* levantamento");
  }
  return lines.join("\n");
}
