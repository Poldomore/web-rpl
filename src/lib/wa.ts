import { formatDate, rupiah, SCHEME_LABEL, PAYMENT_LABEL } from './format';
import type { PurchaseOrder, PurchaseOrderItem } from './db';

export const waLink = (phone: string, text?: string) => `https://wa.me/${phone}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export function scheduleText(po: PurchaseOrder) {
  return po.scheme === 'CONTRACT' ? `${formatDate(po.startDate!)} – ${formatDate(po.endDate!)}` : formatDate(po.deliveryDate!);
}

/** PRD §4.8 message template. */
export function ownerMessage(po: PurchaseOrder, items: PurchaseOrderItem[]) {
  const pad = '              ';
  const pkg = items.map((i, n) => `${n ? pad : ''}${i.packageName} × ${i.qty} porsi`).join('\n');
  return [
    'Halo Masakin, saya sudah melakukan pembayaran.',
    '',
    `No. PO      : ${po.poNumber}`,
    `Nama        : ${po.recipientName}`,
    `No. HP      : ${po.phone}`,
    `Paket       : ${pkg}`,
    `Skema       : ${SCHEME_LABEL[po.scheme]}`,
    `Tanggal     : ${scheduleText(po)}`,
    `Total       : ${rupiah(po.grandTotal)}`,
    `Dibayar     : ${rupiah(po.amountPaid)} (${PAYMENT_LABEL[po.paymentOption]})`,
    `Sisa        : ${rupiah(po.grandTotal - po.amountPaid)}`,
    `Alamat      : ${po.address}`,
    `Catatan     : ${po.notes || '-'}`,
  ].join('\n');
}
