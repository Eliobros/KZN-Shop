"use server";

import { z } from "zod";
import { notifyAdminRefundRequested } from "@/lib/admin-notify";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { MAX_REFUND_VIDEO_SECONDS, getVideoDuration, parseRefundAsset } from "@/lib/cloudinary";
import { REFUND_WINDOW_MS } from "@/lib/order-status";

export type RefundState = { error?: string; ok?: boolean } | undefined;

const schema = z.object({
  orderId: z.string().regex(/^[a-f\d]{24}$/i, "Pedido inválido."),
  reason: z.string().trim().min(15, "Descreva o problema com pelo menos 15 caracteres.").max(1000, "Descrição demasiado longa (máx. 1000)."),
  photos: z.array(z.string()).length(2, "Envie exatamente 2 fotos."),
  video: z.string().min(1, "Envie o vídeo de prova."),
});

export async function requestRefund(input: { orderId: string; reason: string; photos: string[]; video: string }): Promise<RefundState> {
  const user = await requireUser("/conta");

  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { orderId, reason, photos, video } = parsed.data;

  // Provas: so URLs da nossa conta Cloudinary, na pasta de reembolsos, do tipo certo.
  if (new Set(photos).size !== 2) return { error: "Envie 2 fotos diferentes." };
  if (photos.some((p) => !parseRefundAsset(p, "image"))) return { error: "Foto inválida. Envie-a pelo formulário." };
  const videoId = parseRefundAsset(video, "video");
  if (!videoId) return { error: "Vídeo inválido. Envie-o pelo formulário." };

  const duration = await getVideoDuration(videoId);
  if (duration === null) console.warn(`[refund] duracao do video ${videoId} nao verificada no servidor`);
  else if (duration > MAX_REFUND_VIDEO_SECONDS + 1) {
    return { error: `O vídeo tem mais de ${MAX_REFUND_VIDEO_SECONDS} segundos.` };
  }

  // Elegibilidade (sempre no servidor): pedido do cliente, entregue, dentro de 48 h, e sem pedido anterior.
  const order = await db.order.findFirst({ where: { id: orderId, userId: user.id } });
  if (!order) return { error: "Pedido não encontrado." };
  if (order.refundRequestedAt) return { error: "Já existe um pedido de reembolso para esta encomenda." };
  if (order.status !== "DELIVERED" || !order.deliveredAt) return { error: "Só é possível pedir reembolso de encomendas entregues." };
  if (Date.now() - order.deliveredAt.getTime() > REFUND_WINDOW_MS) {
    return { error: "O prazo de 48 horas para pedir reembolso já encerrou." };
  }

  // Atualizacao atomica: so passa se continuar DELIVERED e dentro do prazo.
  const r = await db.order.updateMany({
    where: {
      id: orderId,
      userId: user.id,
      status: "DELIVERED",
      deliveredAt: { gte: new Date(Date.now() - REFUND_WINDOW_MS) },
    },
    data: {
      status: "REFUND_REQUESTED",
      refundRequestedAt: new Date(),
      refundReason: reason,
      refundProofPhotos: photos,
      refundProofVideo: video,
    },
  });
  if (r.count !== 1) return { error: "Não foi possível registar o pedido. O prazo pode ter encerrado." };

  await notifyAdminRefundRequested(orderId);
  return { ok: true };
}
