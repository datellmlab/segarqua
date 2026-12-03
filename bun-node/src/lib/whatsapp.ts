export interface OrderLine { name: string; qty: number; price: number; }
export interface OrderMessageInput {
  customerName: string; address: string; phone?: string;
  items: OrderLine[]; deliveryFee: number; notes?: string;
}

export function formatOrderMessage(o: OrderMessageInput): string {
  const subtotal = o.items.reduce((s, i) => s + i.qty * i.price, 0);
  const lines = o.items.map((i) => `- ${i.qty}x ${i.name} @ Rp${i.price.toLocaleString("id-ID")} = Rp${(i.qty * i.price).toLocaleString("id-ID")}`);
  const parts = [
    "Halo SegarQua, saya mau pesan:",
    ...lines,
    `Subtotal: Rp${subtotal.toLocaleString("id-ID")}`,
    `Ongkir: ${o.deliveryFee === 0 ? "GRATIS" : "Rp" + o.deliveryFee.toLocaleString("id-ID")}`,
    `Total: Rp${(subtotal + o.deliveryFee).toLocaleString("id-ID")}`,
    `Nama: ${o.customerName}`,
    `Alamat: ${o.address}`,
  ];
  if (o.phone) parts.push(`No. HP: ${o.phone}`);
  if (o.notes) parts.push(`Catatan: ${o.notes}`);
  return parts.join("\n");
}

export function buildWhatsAppUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
export function whatsappUrlForOrder(number: string, o: OrderMessageInput): string {
  return buildWhatsAppUrl(number, formatOrderMessage(o));
}
