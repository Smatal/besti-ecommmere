'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, PenLine, Star, X } from 'lucide-react';
import { getProductReviewsAction, submitReviewAction } from '@/backend/actions/review.actions';
import type { PublicReview, ReviewSummary } from '@/shared/schemas/review.schema';

const EMPTY_SUMMARY: ReviewSummary = { average: 0, count: 0, distribution: [0, 0, 0, 0, 0] };
const STAR_WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="rv-stars" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="rv-star" style={{ width: size, height: size }}>
            <Star size={size} className="rv-star-empty" strokeWidth={1.6} />
            <span className="rv-star-fill" style={{ width: `${fill * 100}%` }}>
              <Star size={size} strokeWidth={1.6} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function ProductReviews({ productId, productName }: { productId: string; productName: string }) {
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>(EMPTY_SUMMARY);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [sent, setSent] = useState<null | { verifiedBuyer: boolean }>(null);

  const load = useCallback(
    async (nextPage: number) => {
      setLoading(true);
      const res = await getProductReviewsAction(productId, nextPage);
      if (res.success && res.data) {
        setSummary(res.data.summary);
        setReviews((prev) => (nextPage === 0 ? res.data!.reviews : [...prev, ...res.data!.reviews]));
        setHasMore(res.data.hasMore);
        setPage(nextPage);
      }
      setLoading(false);
    },
    [productId]
  );

  useEffect(() => {
    setReviews([]);
    setSummary(EMPTY_SUMMARY);
    setFormOpen(false);
    setSent(null);
    load(0);
  }, [load]);

  const max = Math.max(1, ...summary.distribution);

  return (
    <section id="pdp-reviews" className="rv-section" aria-labelledby="rv-heading">
      <div className="rv-header">
        <h3 id="rv-heading" className="rv-heading">Customer Reviews</h3>
        {!formOpen && !sent && (
          <button type="button" className="rv-write-btn" onClick={() => setFormOpen(true)}>
            <PenLine size={16} />
            Write a Review
          </button>
        )}
      </div>

      {sent && (
        <div className="rv-thanks" role="status">
          <BadgeCheck size={20} />
          <div>
            <strong>Thank you for your review!</strong>
            <span>
              It will appear here once our team has checked it
              {sent.verifiedBuyer ? ', with a Verified Buyer badge.' : '.'}
            </span>
          </div>
        </div>
      )}

      {formOpen && (
        <ReviewForm
          productId={productId}
          productName={productName}
          onCancel={() => setFormOpen(false)}
          onSent={(r) => {
            setFormOpen(false);
            setSent(r);
          }}
        />
      )}

      {summary.count > 0 ? (
        <div className="rv-summary">
          <div className="rv-summary-score">
            <div className="rv-average">{summary.average.toFixed(1)}</div>
            <Stars value={summary.average} size={18} />
            <div className="rv-count">
              {summary.count} review{summary.count === 1 ? '' : 's'}
            </div>
          </div>
          <div className="rv-bars">
            {[5, 4, 3, 2, 1].map((star) => {
              const n = summary.distribution[star - 1];
              return (
                <div key={star} className="rv-bar-row">
                  <span className="rv-bar-label">{star} ★</span>
                  <span className="rv-bar-track">
                    <span className="rv-bar-fill" style={{ width: `${(n / max) * 100}%` }} />
                  </span>
                  <span className="rv-bar-num">{n}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        !loading &&
        !formOpen &&
        !sent && (
          <div className="rv-empty">
            <p>No reviews yet. Tried {productName}? Be the first to share how it worked for you.</p>
          </div>
        )
      )}

      {reviews.length > 0 && (
        <ul className="rv-list">
          {reviews.map((r) => (
            <li key={r.id} className="rv-item">
              <div className="rv-item-top">
                <Stars value={r.rating} size={14} />
                {r.title && <strong className="rv-item-title">{r.title}</strong>}
              </div>
              <p className="rv-item-comment">{r.comment}</p>
              <div className="rv-item-meta">
                <span className="rv-item-name">{r.customerName}</span>
                {r.verifiedBuyer && (
                  <span className="rv-verified">
                    <BadgeCheck size={13} /> Verified Buyer
                  </span>
                )}
                <span className="rv-item-date">{formatDate(r.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {hasMore && (
        <button type="button" className="rv-more" onClick={() => load(page + 1)} disabled={loading}>
          {loading ? 'Loading…' : 'Show more reviews'}
        </button>
      )}
    </section>
  );
}

function ReviewForm({
  productId,
  productName,
  onCancel,
  onSent,
}: {
  productId: string;
  productName: string;
  onCancel: () => void;
  onSent: (r: { verifiedBuyer: boolean }) => void;
}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  // Clear a shown error as soon as the customer changes something.
  useEffect(() => {
    setError('');
  }, [rating, name, title, comment, phone]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!rating) return setError('Please choose a star rating.');
    if (name.trim().length < 2) return setError('Please enter your name.');
    if (comment.trim().length < 10) return setError('Please write at least 10 characters about the product.');
    setSending(true);
    const res = await submitReviewAction({ productId, rating, customerName: name, title, comment, phone, website });
    setSending(false);
    if (res.success && res.data) onSent(res.data);
    else setError(res.error || 'Something went wrong. Please try again.');
  };

  const shown = hover || rating;

  return (
    <form className="rv-form" onSubmit={submit} noValidate>
      <div className="rv-form-head">
        <strong>Review {productName}</strong>
        <button type="button" className="rv-form-close" onClick={onCancel} aria-label="Close review form">
          <X size={18} />
        </button>
      </div>

      <div className="rv-field">
        <span className="rv-label">Your rating *</span>
        <div className="rv-star-picker" role="radiogroup" aria-label="Star rating" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={rating === i}
              aria-label={`${i} star${i > 1 ? 's' : ''}`}
              className={`rv-pick${i <= shown ? ' on' : ''}`}
              onMouseEnter={() => setHover(i)}
              onClick={() => setRating(i)}
            >
              <Star size={28} strokeWidth={1.6} />
            </button>
          ))}
          <span className="rv-pick-word">{STAR_WORDS[shown]}</span>
        </div>
      </div>

      <div className="rv-grid">
        <label className="rv-field">
          <span className="rv-label">Your name *</span>
          <input className="rv-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. Priya Sharma" />
          <span className="rv-hint">Shown as first name and initial, e.g. &ldquo;Priya S.&rdquo;</span>
        </label>
        <label className="rv-field">
          <span className="rv-label">Phone used to order (optional)</span>
          <input
            className="rv-input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="tel"
            maxLength={20}
            placeholder="10-digit mobile number"
          />
          <span className="rv-hint">Adds a Verified Buyer badge if it matches your order. Never shown.</span>
        </label>
      </div>

      <label className="rv-field">
        <span className="rv-label">Title (optional)</span>
        <input className="rv-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Sum it up in a few words" />
      </label>

      <label className="rv-field">
        <span className="rv-label">Your review *</span>
        <textarea
          className="rv-input rv-textarea"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          rows={4}
          placeholder="How did it work for your skin or hair? How long have you used it?"
        />
        <span className="rv-hint rv-hint-right">{comment.length}/1000</span>
      </label>

      {/* Honeypot: hidden from people. */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="rv-hp"
        aria-hidden
      />

      {error && <p className="rv-error" role="alert">{error}</p>}

      <div className="rv-form-actions">
        <button type="button" className="rv-cancel" onClick={onCancel} disabled={sending}>
          Cancel
        </button>
        <button type="submit" className="rv-submit" disabled={sending}>
          {sending ? 'Sending…' : 'Submit Review'}
        </button>
      </div>
      <p className="rv-note">Reviews are checked by our team before they are published.</p>
    </form>
  );
}
