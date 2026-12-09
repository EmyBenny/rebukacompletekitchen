import React, { useState } from 'react';
import {
  ChevronLeft,
  Heart,
  Share2,
  Star,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
  Truck,
  RotateCcw,
  ShieldCheck,
  MessageSquarePlus,
  X,
} from 'lucide-react';
import { CurrencyCode, Product, ProductReview, ProductVariant } from '../types';
import { formatPrice, getDiscountPct } from '../data/catalog';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: Product;
  currency: CurrencyCode;
  isWishlisted: boolean;
  reviews: ProductReview[];
  isSignedIn: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, variant: ProductVariant, quantity: number) => void;
  onSubmitReview: (productId: string, rating: number, title: string, comment: string) => Promise<void>;
  onRequireSignIn: () => void;
  onShareToast: (msg: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  currency,
  isWishlisted,
  reviews,
  isSignedIn,
  onClose,
  onToggleWishlist,
  onAddToCart,
  onSubmitReview,
  onRequireSignIn,
  onShareToast,
}) => {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(product.variants[0].id);
  const [quantity, setQuantity] = useState<number>(1);
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [showReviewForm, setShowReviewForm] = useState<boolean>(false);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewTitle, setReviewTitle] = useState<string>('');
  const [reviewComment, setReviewComment] = useState<string>('');
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string>('');

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const discountPct = getDiscountPct(activeVariant.priceNgn, activeVariant.originalPriceNgn);

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const combinedRating =
    productReviews.length > 0
      ? (
          (product.rating * 10 + productReviews.reduce((acc, r) => acc + r.rating, 0)) /
          (10 + productReviews.length)
        ).toFixed(1)
      : product.rating.toFixed(1);

  const handleShare = async () => {
    const shareText = `${product.name} (${activeVariant.label}) at R. Ebuke Complete Kitchen — ${formatPrice(activeVariant.priceNgn, currency)}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
      onShareToast('Product link & details copied to clipboard');
    } catch {
      onShareToast('Ready to share: ' + product.name);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    if (!reviewTitle.trim() || reviewComment.trim().length < 3) {
      setReviewError('Please add a short title and at least 3 characters for your review.');
      return;
    }
    setSubmittingReview(true);
    try {
      await onSubmitReview(product.id, reviewRating, reviewTitle.trim(), reviewComment.trim());
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
      setShowReviewForm(false);
    } catch (err: unknown) {
      setReviewError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F1915]/50 backdrop-blur-xs sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="relative w-full max-w-4xl max-h-[94vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[#FAF6F0] shadow-2xl border border-[#E8DFD1]">
        {/* Top Action Bar matching Screen 3 */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-3.5 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#EAE1D3]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to catalog"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3ECE1] text-[#1F1915] hover:bg-[#E7DDD0] transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#63584E]">
            {product.categoryLabel}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                isWishlisted
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-[#F3ECE1] text-[#1F1915] hover:bg-[#E7DDD0]'
              }`}
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share product"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3ECE1] text-[#1F1915] hover:bg-[#E7DDD0] transition-colors"
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product view"
              className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full bg-[#F3ECE1] text-[#1F1915] hover:bg-[#E7DDD0] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main 2-column Contiguous Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 sm:p-6">
          {/* Left: Product Visual Gallery */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-white border border-[#EAE1D3]">
              <ProductVisual
                image={product.image}
                visualType={product.visualType}
                alt={`${product.name} — ${activeVariant.label}`}
                className={activeSlide === 1 ? 'scale-105 transition-transform duration-300' : 'transition-transform duration-300'}
              />
              {activeSlide === 2 && (
                <div className="absolute inset-0 bg-[#1F1915]/85 text-white p-6 flex flex-col justify-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#F97316]">
                    Technical Highlights
                  </p>
                  <ul className="mt-3 space-y-2.5 text-sm">
                    {product.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#60A5FA] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Carousel Dots matching Screen 3 */}
            <div className="mt-3 flex items-center justify-center gap-2">
              {['Studio View', 'Detail Zoom', 'Specifications'].map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setActiveSlide(idx)}
                  aria-label={label}
                  className={`h-2 rounded-full transition-all ${
                    activeSlide === idx ? 'w-6 bg-[#EA580C]' : 'w-2 bg-[#D6CBBC]'
                  }`}
                />
              ))}
            </div>

            {/* Highlights list below gallery on desktop */}
            <div className="mt-5 rounded-2xl bg-white p-4 border border-[#EAE1D3]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#63584E] mb-2.5">
                Why cooks choose this model
              </p>
              <ul className="space-y-2 text-sm text-[#1F1915]">
                {product.highlights.map((hl) => (
                  <li key={hl} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="text-xs font-medium text-[#63584E]">
              {product.brand} · {activeVariant.specDetail}
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1F1915] text-balance">
              {product.name}
            </h2>

            {/* Rating + In Stock row matching Screen 3 */}
            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-sm">
              <div className="flex items-center gap-1.5 font-semibold text-[#1F1915]">
                <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
                <span className="tabular-nums">{combinedRating}</span>
                <span className="font-normal text-[#63584E]">
                  ({product.reviewCount + productReviews.length} reviews)
                </span>
              </div>
              <span className="text-[#D6CBBC]" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#15803D]">
                <CheckCircle2 className="h-4 w-4" />
                In Stock ({activeVariant.stockCount} ready)
              </span>
            </div>

            {/* Price & % OFF row matching Screen 3 */}
            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl font-extrabold text-[#1F1915] tabular-nums">
                {formatPrice(activeVariant.priceNgn, currency)}
              </span>
              {activeVariant.originalPriceNgn > activeVariant.priceNgn && (
                <span className="text-base text-[#8C7F72] line-through tabular-nums">
                  {formatPrice(activeVariant.originalPriceNgn, currency)}
                </span>
              )}
              {discountPct > 0 && (
                <span className="rounded-full bg-[#EA580C] px-3 py-1 text-xs font-bold text-white">
                  {discountPct}% OFF
                </span>
              )}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#574D44]">
              {product.description}
            </p>

            {/* Variant / Size Selector matching Screen 3's Storage Capacity pills */}
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#63584E] mb-2.5">
                {product.variantGroupLabel}
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const isSelected = variant.id === activeVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 border ${
                        isSelected
                          ? 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs'
                          : 'bg-white text-[#1F1915] border-[#DFD5C7] hover:border-[#EA580C]'
                      }`}
                    >
                      {variant.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity Stepper + Primary Add to Cart CTA matching Screen 3 */}
            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center rounded-full bg-white border border-[#DFD5C7] p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#1F1915] hover:bg-[#F3ECE1] transition-colors"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-9 text-center font-semibold tabular-nums text-sm">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#1F1915] hover:bg-[#F3ECE1] transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, activeVariant, quantity);
                  onClose();
                }}
                className="flex-1 flex items-center justify-center gap-2 rounded-full bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold py-3.5 px-6 text-sm sm:text-base transition-colors shadow-sm whitespace-nowrap"
              >
                <ShoppingCart className="h-4 w-4" />
                Add to Cart · {formatPrice(activeVariant.priceNgn * quantity, currency)}
              </button>
            </div>

            {/* Bottom 3-Column Trust Strip matching Screen 3 */}
            <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-white border border-[#EAE1D3] p-3.5 text-center">
              <div className="flex flex-col items-center gap-1">
                <Truck className="h-4 w-4 text-[#1D4ED8]" />
                <span className="text-[11px] font-semibold text-[#1F1915]">Fast Delivery</span>
              </div>
              <div className="flex flex-col items-center gap-1 border-x border-[#EAE1D3]">
                <RotateCcw className="h-4 w-4 text-[#9333EA]" />
                <span className="text-[11px] font-semibold text-[#1F1915]">14-Day Returns</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-[#EA580C]" />
                <span className="text-[11px] font-semibold text-[#1F1915]">Secure Payment</span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <div className="border-t border-[#EAE1D3] px-4 sm:px-6 py-6 bg-white/70">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#1F1915]">
                Verified Customer Reviews
              </h3>
              <p className="text-xs text-[#63584E]">
                Real kitchen feedback stored live for R. Ebuke Complete Kitchen shoppers
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!isSignedIn) {
                  onRequireSignIn();
                } else {
                  setShowReviewForm((prev) => !prev);
                }
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold px-4 py-2 transition-colors whitespace-nowrap"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              {showReviewForm ? 'Cancel Review' : 'Write a Review'}
            </button>
          </div>

          {showReviewForm && (
            <form
              onSubmit={handleReviewSubmit}
              className="mb-5 rounded-2xl bg-white p-4 border border-[#DFD5C7] space-y-3"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#63584E]">Your Rating:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= reviewRating
                            ? 'fill-[#F59E0B] text-[#F59E0B]'
                            : 'text-[#D6CBBC]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                maxLength={120}
                placeholder="Headline (e.g., Steady blue flame and heavy frame)"
                className="w-full rounded-xl border border-[#DFD5C7] bg-[#FAF6F0] px-3.5 py-2 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
              />
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                maxLength={800}
                rows={3}
                placeholder="Share how this cylinder, burner, or appliance performs in your kitchen..."
                className="w-full rounded-xl border border-[#DFD5C7] bg-[#FAF6F0] px-3.5 py-2 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
              />
              {reviewError && <p className="text-xs text-red-600 font-medium">{reviewError}</p>}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-full bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-xs font-semibold px-5 py-2.5 transition-colors"
                >
                  {submittingReview ? 'Posting Review...' : 'Publish Review'}
                </button>
              </div>
            </form>
          )}

          {productReviews.length === 0 ? (
            <p className="text-sm text-[#63584E] py-4">
              Be the first customer to review this model! Tap “Write a Review” above.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {productReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl bg-white p-4 border border-[#EAE1D3]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#1F1915]">
                      {rev.authorName}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-[#E5DAC9]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[#1F1915]">{rev.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#63584E]">{rev.comment}</p>
                  <p className="mt-2 text-[11px] text-[#1D4ED8] font-medium">
                    {rev.verifiedPurchase ? 'Verified Kitchen Buyer' : 'Customer Review'} ·{' '}
                    {new Date(rev.createdAtMs).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
