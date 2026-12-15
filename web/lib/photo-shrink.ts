"use client";
// Shrinks a photo on the maker's phone before it is sent (docs/photo-upload-plan.md): a 4–6 MB camera
// photo becomes about 0.3–0.5 MB, which saves the maker's data bundle and works on slow networks.
// Plain browser features only (works on budget Android phones). The phone's browser turns the photo
// the right way up when drawing it.
import { importAuthHeaders } from "./maker/auth";

export const SEND_MAX_SIDE = 1600;

/** Size that fits within max × max, keeping the shape; never enlarges. */
export function fitWithin(width: number, height: number, max = SEND_MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("unreadable")); };
    img.src = url;
  });
}

export async function shrinkPhoto(file: Blob): Promise<Blob> {
  let img: HTMLImageElement;
  try {
    img = await loadImage(file);
  } catch {
    throw new Error("This phone can't open that photo. Try taking a new one, or choose a different photo.");
  }
  const size = fitWithin(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.fillStyle = "#fff"; // see-through parts of a PNG become white, not black
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.drawImage(img, 0, 0, size.width, size.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  return blob ?? file;
}

/** Shrinks and sends the photo; returns the addresses of Asili's small and large copies. */
export async function uploadPhoto(file: Blob): Promise<{ small: string; large: string }> {
  const photo = await shrinkPhoto(file);
  let res: Response;
  try {
    res = await fetch("/api/photo", {
      method: "POST",
      headers: { ...(await importAuthHeaders()), "Content-Type": photo.type || "image/jpeg" },
      body: photo,
    });
  } catch {
    throw new Error("The photo didn't send. Check your connection and try again.");
  }
  const body = (await res.json().catch(() => null)) as { ok?: boolean; small?: string; large?: string; message?: string } | null;
  if (!res.ok || !body?.ok || !body.small || !body.large) {
    throw new Error(body?.message || "Couldn't add the photo just now. Please try again.");
  }
  return { small: body.small, large: body.large };
}
