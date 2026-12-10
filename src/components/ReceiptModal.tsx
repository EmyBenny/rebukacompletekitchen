import React from 'react';
import { Printer, X, MessageCircle, CheckCircle2, Phone } from 'lucide-react';
import { CurrencyCode, PosSaleRecord } from '../types';
import {
  STORE_ADDRESS,
  STORE_NAME,
  STORE_PHONE_DISPLAY,
  formatPrice,
} from '../data/catalog';
import { BRAND_LOGO_SRC } from './BrandLogo';

interface ReceiptModalProps {
  sale: PosSaleRecord | null;
  currency: CurrencyCode;
  onClose: () => void;
}

const PAYMENT_LABELS: Record<PosSaleRecord['paymentMethod'], string> = {
  cash: 'Cash Payment',
  pos_card: 'POS Card Terminal',
  transfer: 'Bank Transfer',
};

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  sale,
  currency,
  onClose,
}) => {
  if (!sale) return null;

  const formattedDate = new Date(sale.createdAtMs).toLocaleString('en-NG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const handlePrint = () => {
    window.print();
  };

  const whatsappReceiptText = [
    `*${STORE_NAME}*`,
    `Tel / WhatsApp: ${STORE_PHONE_DISPLAY}`,
    `Receipt No: ${sale.receiptNumber}`,
    `Date: ${formattedDate}`,
    `Customer: ${sale.customerName}`,
    '------------------------',
    ...sale.items.map(
      (i) =>
        `${i.quantity}x ${i.productName} (${i.variantLabel}) - ${formatPrice(
          i.unitPriceNgn * i.quantity,
          currency
        )}`
    ),
    '------------------------',
    `Subtotal: ${formatPrice(sale.subtotal, currency)}`,
    ...(sale.discount > 0 ? [`Discount: -${formatPrice(sale.discount, currency)}`] : []),
    `*TOTAL PAID: ${formatPrice(sale.total, currency)}*`,
    `Payment: ${PAYMENT_LABELS[sale.paymentMethod]}`,
    '',
    'Thank you for shopping at R. Ebuka Complete Kitchen!',
  ].join('\n');

  const rawDigits = sale.customerPhone.replace(/\D/g, '');
  const targetWaNumber =
    rawDigits.length >= 10
      ? rawDigits.startsWith('0')
        ? `234${rawDigits.slice(1)}`
        : rawDigits
      : '2349015930573';
  const whatsappUrl = `https://wa.me/${targetWaNumber}?text=${encodeURIComponent(whatsappReceiptText)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1915]/60 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt ${sale.receiptNumber}`}
    >
      <div className="w-full max-w-md rounded-3xl bg-[#FAF6F0] border border-[#DFD5C7] shadow-2xl overflow-hidden">
        {/* Top Modal Controls (hidden during print) */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 bg-white border-b border-[#EAE1D3]">
          <div className="flex items-center gap-2 text-xs font-bold text-[#15803D]">
            <CheckCircle2 className="h-4 w-4" />
            <span>In-Store Sale Recorded &amp; Stock Updated</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt modal"
            className="h-8 w-8 rounded-full bg-[#F3ECE1] hover:bg-[#E7DDD0] flex items-center justify-center text-[#1F1915]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Printable Receipt Paper */}
        <div className="p-4 sm:p-5">
          <div
            id="printable-receipt"
            className="rounded-2xl bg-white border border-[#DFD5C7] p-5 text-[#1F1915] shadow-xs"
          >
            {/* Store Receipt Header */}
            <div className="text-center border-b border-dashed border-[#D6CBBC] pb-4">
              <div className="inline-block h-12 w-12 rounded-full overflow-hidden ring-2 ring-[#EA580C]/40 mb-2 bg-[#1D4ED8]">
                <img
                  src={BRAND_LOGO_SRC}
                  alt={STORE_NAME}
                  className="h-full w-full object-cover scale-[1.18]"
                />
              </div>
              <h2 className="font-display text-lg font-extrabold tracking-tight text-[#1D4ED8]">
                {STORE_NAME}
              </h2>
              <p className="text-[11px] text-[#63584E] mt-0.5">{STORE_ADDRESS}</p>
              <p className="text-xs font-semibold text-[#1F1915] mt-1 inline-flex items-center justify-center gap-1">
                <Phone className="h-3 w-3 text-[#EA580C]" />
                WhatsApp &amp; Tel: <span className="font-mono">{STORE_PHONE_DISPLAY}</span>
              </p>
            </div>

            {/* Receipt Meta */}
            <div className="py-3 border-b border-dashed border-[#D6CBBC] text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-[#63584E]">Receipt No:</span>
                <span className="font-mono font-bold">{sale.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#63584E]">Date &amp; Time:</span>
                <span className="tabular-nums">{formattedDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#63584E]">Customer:</span>
                <span className="font-semibold">{sale.customerName}</span>
              </div>
              {sale.customerPhone && (
                <div className="flex justify-between">
                  <span className="text-[#63584E]">Customer Phone:</span>
                  <span className="font-mono">{sale.customerPhone}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#63584E]">Served By:</span>
                <span>{sale.cashierName}</span>
              </div>
            </div>

            {/* Itemized Lines */}
            <div className="py-3 border-b border-dashed border-[#D6CBBC]">
              <div className="grid grid-cols-12 text-[10px] font-bold uppercase tracking-wider text-[#63584E] pb-1.5">
                <span className="col-span-6">Item / Size</span>
                <span className="col-span-2 text-center">Qty</span>
                <span className="col-span-4 text-right">Amount</span>
              </div>
              <div className="space-y-2">
                {sale.items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${item.variantId}-${idx}`}
                    className="grid grid-cols-12 items-start text-xs gap-1"
                  >
                    <div className="col-span-6">
                      <p className="font-semibold text-[#1F1915] leading-snug">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-[#63584E]">
                        {item.variantLabel} · {formatPrice(item.unitPriceNgn, currency)}
                      </p>
                    </div>
                    <div className="col-span-2 text-center font-mono font-semibold tabular-nums">
                      ×{item.quantity}
                    </div>
                    <div className="col-span-4 text-right font-semibold tabular-nums">
                      {formatPrice(item.unitPriceNgn * item.quantity, currency)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="py-3 border-b border-dashed border-[#D6CBBC] space-y-1.5 text-xs">
              <div className="flex justify-between text-[#63584E]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#1F1915]">
                  {formatPrice(sale.subtotal, currency)}
                </span>
              </div>
              {sale.discount > 0 && (
                <div className="flex justify-between text-[#9333EA]">
                  <span>Store Discount</span>
                  <span className="tabular-nums font-semibold">
                    -{formatPrice(sale.discount, currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-base font-display font-extrabold text-[#1F1915] pt-1">
                <span>TOTAL PAID</span>
                <span className="tabular-nums">{formatPrice(sale.total, currency)}</span>
              </div>
              <div className="flex justify-between text-[#63584E] pt-1">
                <span>Payment Method</span>
                <span className="font-semibold text-[#1F1915]">
                  {PAYMENT_LABELS[sale.paymentMethod]}
                </span>
              </div>
              {sale.paymentMethod === 'cash' &&
                typeof sale.amountTendered === 'number' &&
                sale.amountTendered > 0 && (
                  <>
                    <div className="flex justify-between text-[#63584E]">
                      <span>Cash Tendered</span>
                      <span className="tabular-nums">
                        {formatPrice(sale.amountTendered, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#15803D] font-semibold">
                      <span>Change Due</span>
                      <span className="tabular-nums">
                        {formatPrice(sale.changeDue ?? 0, currency)}
                      </span>
                    </div>
                  </>
                )}
            </div>

            {sale.note && (
              <div className="py-2 border-b border-dashed border-[#D6CBBC] text-[11px] text-[#574D44]">
                <span className="font-semibold">Counter Note:</span> {sale.note}
              </div>
            )}

            {/* Receipt Footer */}
            <div className="pt-4 text-center space-y-1.5">
              <p className="text-[11px] font-semibold text-[#1F1915]">
                Cylinders, Burners &amp; Appliances Tested for Safety
              </p>
              <p className="text-[10px] text-[#63584E]">
                Goods checked at counter. Keep receipt for warranty or 14-day exchange.
              </p>
              <p className="font-mono text-[10px] tracking-widest text-[#8C7F72] pt-1">
                *{sale.receiptNumber}*
              </p>
            </div>
          </div>
        </div>

        {/* Print & Share Actions */}
        <div className="no-print px-5 pb-5 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold py-3 px-4 transition-colors shadow-xs"
          >
            <Printer className="h-4 w-4" />
            Print Receipt
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold py-3 px-4 transition-colors shadow-xs"
          >
            <MessageCircle className="h-4 w-4" />
            Send on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
};
