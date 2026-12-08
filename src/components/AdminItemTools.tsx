import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminImportRoblox, adminPrepareRoblox, adminSetItemSale } from "@/lib/admin.functions";
import { parseRbxm } from "@/lib/rbxm";
import { isOffsaleNow } from "@/lib/format";

const inputClass = "h-9 rounded-md border border-input bg-card px-3 text-sm";
const buttonClass = "rounded-md border border-border px-3 py-1 text-xs font-bold hover:bg-surface disabled:opacity-50";
type SaleItem = { id: string; name: string; price: number; class: string; sale_behavior: string; stock: number | null; sale_ends_at: string | null };

export function RobloxImportTool({ onSaved }: { onSaved: () => void | Promise<void> }) {
  const [link, setLink] = useState("");
  const [result, setResult] = useState("");
  const [importedId, setImportedId] = useState<string | null>(null);
  const prepare = useServerFn(adminPrepareRoblox);
  const finish = useServerFn(adminImportRoblox);
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (url: string) => {
      const model = await prepare({ data: { link: url } });
      const binary = Uint8Array.from(atob(model.modelB64), c => c.charCodeAt(0));
      const meta = parseRbxm(binary.buffer);
      return finish({ data: { link: url, meta } });
    },
    onSuccess: async item => {
      setResult(`Copied ${item.name} as a hidden item. Use Unhide in Catalog items when it is ready.`);
      setImportedId(item.id);
      toast.success("Item copied and hidden.");
      await qc.invalidateQueries({ queryKey: ["admin-items"] });
      await onSaved();
    },
    onError: error => { setResult(error.message); toast.error(error.message); },
  });
  return <section className="rb-card mt-4 p-5">
    <h2 className="rb-heading">Copy from Roblox</h2>
    <p className="mb-3 text-sm text-muted-foreground">Import a classic mesh accessory's name, description, image, mesh, texture and attachment. Copies start hidden.</p>
    <form className="flex flex-col gap-3 sm:flex-row" onSubmit={e => { e.preventDefault(); setResult(""); setImportedId(null); mutation.mutate(link); }}>
      <input aria-label="Roblox item link" type="url" required value={link} onChange={e => setLink(e.target.value)} placeholder="https://www.roblox.com/catalog/1029025/The-Classic-ROBLOX-Fedora" className={`${inputClass} min-w-0 flex-1`} />
      <button type="submit" disabled={mutation.isPending} className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">{mutation.isPending ? "Copying..." : "Copy as hidden item"}</button>
    </form>
    <p className="mt-2 text-xs text-muted-foreground">Only import items you have permission to use. Restricted assets, layered clothing, bundles, gear and face decals cannot be copied here.</p>
    {result && <p role="status" className="mt-3 text-sm">{result}</p>}
    {importedId && <Link className="mt-2 inline-block text-sm font-semibold text-primary hover:underline" to="/item/$itemId" params={{ itemId: importedId }}>View copied item</Link>}
  </section>;
}

export function ItemSaleEditor({ item, onSaved }: { item: SaleItem; onSaved: () => void | Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"normal" | "limited" | "limitedu" | "offsale">(item.sale_behavior === "offsale" ? "offsale" : item.class as "normal" | "limited" | "limitedu");
  const [price, setPrice] = useState(String(item.price));
  const [stock, setStock] = useState(item.stock === null ? "" : String(item.stock));
  const [seconds, setSeconds] = useState("0");
  const save = useServerFn(adminSetItemSale);
  const qc = useQueryClient();
  const mutation = useMutation({ mutationFn: save, onSuccess: async () => {
    toast.success("Sale settings saved."); setOpen(false);
    await Promise.all([qc.invalidateQueries({ queryKey: ["item"] }), qc.invalidateQueries({ queryKey: ["catalog"] }), qc.invalidateQueries({ queryKey: ["admin-items"] })]);
    await onSaved();
  }, onError: error => toast.error(error.message) });
  if (!open) return <button className={buttonClass} onClick={() => setOpen(true)}>Sale settings</button>;
  return <form aria-label={`Sale settings for ${item.name}`} className="w-full rounded-md border border-border p-3" onSubmit={e => { e.preventDefault(); mutation.mutate({ data: { itemId: item.id, mode, price: Number(price), stock: stock.trim() ? Number(stock) : null, seconds: Number(seconds) } }); }}>
    <div className="grid gap-3 sm:grid-cols-4">
      <label className="grid gap-1 text-xs">Sale type<select aria-label="Sale type" className={inputClass} value={mode} onChange={e => setMode(e.target.value as typeof mode)}><option value="normal">On sale</option><option value="limited">Limited</option><option value="limitedu">Limited U</option><option value="offsale">Offsale</option></select></label>
      <label className="grid gap-1 text-xs">Price<input aria-label="Sale price" className={inputClass} type="number" min="0" required value={price} onChange={e => setPrice(e.target.value)} /></label>
      {mode !== "normal" && <>
        <label className="grid gap-1 text-xs">Stock (blank = unlimited)<input aria-label="Sale stock" className={inputClass} type="number" min="0" value={stock} onChange={e => setStock(e.target.value)} /></label>
        <label className="grid gap-1 text-xs">Timer in seconds (0 = none)<input aria-label="Sale timer in seconds" className={inputClass} type="number" min="0" max="31536000" required value={seconds} onChange={e => setSeconds(e.target.value)} /></label>
      </>}
    </div>
    <p className="my-2 text-xs text-muted-foreground">{mode === "offsale" ? "Stock or timer starts a sale. When either runs out, buying stops without resale. Leave both empty/zero to go offsale immediately." : mode === "normal" ? "Sells normally without a stock or timer limit." : "Leave stock blank and timer at 0 to make this item limited immediately. Otherwise, it becomes limited when either runs out."}</p>
    {item.sale_behavior === "offsale" && isOffsaleNow({ ...item, sale_behavior: "offsale" }) && <p className="mb-2 text-xs font-bold">Currently offsale</p>}
    <div className="flex gap-2"><button disabled={mutation.isPending} className={buttonClass}>{mutation.isPending ? "Saving..." : "Save sale settings"}</button><button type="button" className={buttonClass} onClick={() => setOpen(false)}>Cancel</button></div>
  </form>;
}
