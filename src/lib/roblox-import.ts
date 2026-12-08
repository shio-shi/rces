import { z } from "zod";
export function robloxCatalogId(link: string) {
  let url: URL;
  try { url = new URL(link); } catch { throw new Error("Paste a Roblox catalog item link."); }
  const match = url.pathname.match(/^\/catalog\/(\d+)(?:\/|$)/);
  if (url.protocol !== "https:" || !["www.roblox.com", "roblox.com"].includes(url.hostname) || url.port || !match?.[1])
    throw new Error("Use an https://www.roblox.com/catalog/ item link.");
  return match[1];
}
export const robloxImportSchema = z.object({
  link: z.string().max(1000).transform(robloxCatalogId),
});
export const robloxMetaSchema = z.object({
  name: z.string().max(500),
  attachmentName: z.string().max(100).nullable(),
  attachmentPos: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
  attachmentRot: z.array(z.number().finite()).length(9),
  meshId: z.string().regex(/^\d+$/).nullable(),
  textureId: z.string().regex(/^\d+$/).nullable(),
  scale: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
  offset: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
  handleSize: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
  isMeshPart: z.boolean(),
});
