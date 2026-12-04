const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // limite do plano gratuito do Cloudinary
export const MAX_VIDEO_SECONDS = 90;

type Kind = "image" | "video";

/** Envia um ficheiro diretamente para o Cloudinary com assinatura do servidor. Devolve o URL seguro. */
export async function uploadToCloudinary(
  file: File,
  opts: { kind?: Kind; signatureUrl?: string; onProgress?: (percent: number) => void } = {},
): Promise<string> {
  const kind = opts.kind ?? "image";
  const signatureUrl = opts.signatureUrl ?? "/api/admin/upload-signature";

  const sigRes = await fetch(signatureUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind }),
  });
  if (!sigRes.ok) {
    const body = await sigRes.json().catch(() => null);
    throw new Error(body?.error ?? "Não foi possível autorizar o envio.");
  }
  const s = await sigRes.json();

  const fd = new FormData();
  fd.append("file", file);
  fd.append("api_key", s.apiKey);
  fd.append("timestamp", String(s.timestamp));
  fd.append("signature", s.signature);
  fd.append("folder", s.folder);
  fd.append("allowed_formats", s.allowedFormats);

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${s.cloudName}/${kind}/upload`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) opts.onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new Error("Falha de rede no envio. Tente novamente."));
    xhr.onload = () => {
      let data: { secure_url?: string; error?: { message?: string } } | null = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // resposta nao JSON
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.secure_url) resolve(data.secure_url);
      else reject(new Error(data?.error?.message ?? "Falha no envio do ficheiro."));
    };
    xhr.send(fd);
  });
}

/** Imagem de produto (admin). */
export async function uploadImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error(`"${file.name}": use JPG, PNG ou WebP.`);
  }
  if (file.size > MAX_IMAGE_BYTES) throw new Error(`"${file.name}": a imagem excede 10 MB.`);
  return uploadToCloudinary(file, { kind: "image" });
}

/** Le a duracao de um video no navegador, antes de qualquer upload. */
export function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const done = () => URL.revokeObjectURL(url);
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const d = video.duration;
      done();
      if (Number.isFinite(d)) resolve(d);
      else reject(new Error("Não foi possível ler a duração do vídeo."));
    };
    video.onerror = () => {
      done();
      reject(new Error("Não foi possível ler o vídeo. Use um ficheiro MP4."));
    };
    video.src = url;
  });
}

export const REFUND_UPLOAD = { signatureUrl: "/api/upload-signature" } as const;

/** Prova de reembolso (cliente): foto. */
export async function uploadRefundPhoto(file: File, onProgress?: (p: number) => void) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("A foto deve ser JPG, PNG ou WebP.");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("A foto excede 10 MB.");
  return uploadToCloudinary(file, { kind: "image", signatureUrl: REFUND_UPLOAD.signatureUrl, onProgress });
}

/** Prova de reembolso (cliente): video, no maximo 90 s (validado ANTES do upload). */
export async function uploadRefundVideo(file: File, onProgress?: (p: number) => void) {
  if (!file.type.startsWith("video/")) throw new Error("O ficheiro não é um vídeo.");
  if (file.size > MAX_VIDEO_BYTES) throw new Error("O vídeo excede 100 MB. Grave um vídeo mais curto.");
  const seconds = await readVideoDuration(file);
  if (seconds > MAX_VIDEO_SECONDS) {
    throw new Error(`O vídeo tem ${Math.ceil(seconds)} segundos. O máximo permitido é ${MAX_VIDEO_SECONDS} segundos.`);
  }
  return uploadToCloudinary(file, { kind: "video", signatureUrl: REFUND_UPLOAD.signatureUrl, onProgress });
}
