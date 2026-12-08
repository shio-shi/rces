import { robloxMetaSchema } from "./roblox-import";
import type { z } from "zod";
import { parseRobloxMesh } from "./robloxMesh";
const kinds: Record<number, string> = { 8: "hat", 41: "hair", 42: "face", 43: "neck", 44: "shoulder", 45: "front", 46: "back", 47: "waist" };
async function readRoblox(url: string, label: string, max = 6_000_000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) {
    const body = (await res.text()).slice(0, 500);
    console.error(`Roblox ${label} [${res.status}]: ${body}`);
    throw new Error(`Roblox could not provide the ${label} (${res.status}). The item was not imported.`);
  }
  if (Number(res.headers.get("content-length")) > max) throw new Error(`Roblox ${label} is too large to import.`);
  const reader = res.body?.getReader();
  if (!reader) throw new Error(`Roblox returned an empty ${label}.`);
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > max) { await reader.cancel(); throw new Error(`Roblox ${label} is too large to import.`); }
    chunks.push(value);
  }
  const bytes = Buffer.concat(chunks);
  return { bytes, type: res.headers.get("content-type") ?? "" };
}
export async function robloxDetails(id: string) {
  const { bytes } = await readRoblox(`https://economy.roblox.com/v2/assets/${id}/details`, "item details", 100000);
  const info = JSON.parse(bytes.toString()) as { Name?: string; Description?: string; AssetTypeId?: number; PriceInRobux?: number };
  const kind = kinds[info.AssetTypeId ?? -1];
  if (!kind) throw new Error("This importer supports classic mesh accessories (hat, hair, face accessories, neck, shoulder, front, back and waist). Layered clothing, bundles, gear and face decals are not supported.");
  if (!info.Name) throw new Error("Roblox returned no item name.");
  return { name: info.Name, description: info.Description ?? "", kind, price: Math.max(0, info.PriceInRobux ?? 0) };
}
export async function prepareRoblox(id: string) {
  const details = await robloxDetails(id);
  const model = await readRoblox(`https://assetdelivery.roblox.com/v1/asset/?id=${id}`, "model");
  return { ...details, modelB64: model.bytes.toString("base64") };
}
export async function importRoblox(id: string, meta: z.infer<typeof robloxMetaSchema>) {
  const details = await robloxDetails(id);
  if (!meta.meshId) throw new Error("This model has no supported classic accessory mesh. No item was published.");
  const mesh = await readRoblox(`https://assetdelivery.roblox.com/v1/asset/?id=${meta.meshId}`, "mesh");
  if (mesh.bytes.subarray(0,8).toString() !== "version ") throw new Error("Roblox returned an unsupported mesh. No item was published.");
  const version = mesh.bytes.subarray(8,12).toString();
  if (Number(version) >= 6) throw new Error(`Roblox mesh version ${version} is not supported by Copy from Roblox yet. No item was published; use the manual 3D model uploader instead.`);
  if (Number(version) >= 2) {
    const header = new DataView(mesh.bytes.buffer, mesh.bytes.byteOffset, mesh.bytes.byteLength);
    const vertexCount = header.getUint32(version.startsWith("3") ? 21 : 17, true);
    const faceCount = header.getUint32(version.startsWith("3") ? 25 : 21, true);
    if (vertexCount > 150000 || faceCount > 150000) throw new Error("This Roblox mesh is too complex to import.");
  }
  try {
    const geometry = parseRobloxMesh(mesh.bytes);
    if (!geometry.positions.length || !geometry.indices.length) throw new Error("Empty mesh");
  } catch {
    throw new Error("This Roblox mesh could not be read. No item was published.");
  }
  let texture: string | null = null;
  if (meta.textureId) {
    const image = await readRoblox(`https://assetdelivery.roblox.com/v1/asset/?id=${meta.textureId}`, "texture", 2_000_000);
    const png = image.bytes.subarray(0, 4).toString("hex") === "89504e47";
    const jpeg = image.bytes.subarray(0, 2).toString("hex") === "ffd8";
    if (!png && !jpeg) throw new Error("Roblox returned an unsupported texture. No item was published.");
    texture = `data:image/${png ? "png" : "jpeg"};base64,${image.bytes.toString("base64")}`;
  }
  const thumb = await readRoblox(`https://thumbnails.roblox.com/v1/assets?assetIds=${id}&returnPolicy=PlaceHolder&size=420x420&format=Png&isCircular=false`, "thumbnail details", 100000);
  const url = (JSON.parse(thumb.bytes.toString()) as { data?: { state?: string; imageUrl?: string }[] }).data?.[0];
  if (url?.state !== "Completed" || !url.imageUrl) throw new Error("Roblox's thumbnail is not ready. Try again later; no item was published.");
  const imageUrl = new URL(url.imageUrl);
  if (imageUrl.protocol !== "https:" || !imageUrl.hostname.endsWith(".rbxcdn.com")) throw new Error("Roblox returned an unsupported thumbnail address.");
  const image = await readRoblox(imageUrl.href, "thumbnail", 2_000_000);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: item, error } = await supabaseAdmin.from("items").insert({
    ...details, kind: details.kind as never, class: "normal", hidden: true,
    image_url: `data:image/png;base64,${image.bytes.toString("base64")}`,
    rap: details.price, value: details.price,
  }).select("id, name").single();
  if (error) throw new Error(error.message);
  const { error: accessoryError } = await supabaseAdmin.from("item_accessories").insert({
    item_id: item.id, mesh_b64: mesh.bytes.toString("base64"), texture_data_url: texture,
    meta: { ...meta, robloxAssetId: id } as never,
  });
  if (accessoryError) {
    const { error: rollback } = await supabaseAdmin.from("items").delete().eq("id", item.id);
    if (rollback) console.error("Roblox import rollback failed", item.id, rollback.message);
    throw new Error("The accessory could not be saved. Import did not complete.");
  }
  return item;
}
