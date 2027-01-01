'use client';

import React, { useState, useEffect } from 'react';
import { trackOrderAction } from '@/backend/actions/checkout.actions';
import { OrderDetail } from '@/shared/types/order.types';
import { Header } from '@/frontend/components/critical/Header';
import { Footer } from '@/frontend/components/critical/Footer';
import { AlertCircle, CheckCircle2, ArrowRight, PackageCheck } from 'lucide-react';

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qOrder = params.get('orderId');
      if (qOrder) {
        setOrderId(qOrder);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim() || !phone.trim()) return;

    setLoading(true);
    setError(null);
    setOrder(null);

    const res = await trackOrderAction(orderId, phone);
    setLoading(false);

    if (res.success && res.data) {
      setOrder(res.data as OrderDetail);
    } else {
      setError(res.error || 'Order not found');
    }
  };

  return (
    <>
      <Header />
      <main style={{ minHeight: '65vh', padding: '60px 0', background: 'var(--bg-surface)' }}>
        <div className="container" style={{ maxWidth: '640px' }}>
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <span className="section-subhead">Live Order Status</span>
            <h1 className="section-title" style={{ fontSize: '2rem' }}>
              Track Your Bestie Cares Order
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
              Enter your Order ID (e.g. <code>BC-123456</code>) and registered mobile number to
              view live dispatch status and order summary.
            </p>
          </div>

          <form
            onSubmit={handleTrack}
            style={{
              background: '#fff',
              padding: '28px',
              borderRadius: '12px',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-sm)',
              marginBottom: '32px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="text"
                placeholder="Order ID (e.g. BC-123456)"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--border-medium)',
                  fontSize: '0.95rem',
                }}
                required
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <input
                  type="tel"
                  placeholder="Mobile Number used at checkout (10 digits)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '12px 16px',
                    borderRadius: '8px',
                    border: '1.5px solid var(--border-medium)',
                    fontSize: '0.95rem',
                  }}
                  required
                />
                <button
                  type="submit"
                  className="btn btn-dark"
                  disabled={loading}
                  style={{
                    padding: '12px 24px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span>{loading ? 'Tracking...' : 'Track Order'}</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
            {error && (
              <div
                style={{
                  color: '#dc2626',
                  fontSize: '0.85rem',
                  marginTop: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}
          </form>

          {order && (
            <div
              style={{
                background: '#fff',
                padding: '28px',
                borderRadius: '12px',
                border: '1px solid var(--border-light)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid var(--border-light)',
                  paddingBottom: '16px',
                  marginBottom: '20px',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <PackageCheck size={20} style={{ color: 'var(--ink-soft)' }} />
                    <span>Order #{order.id}</span>
                  </h3>
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Placed on{' '}
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <span
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    background: '#dcfce7',
                    color: '#166534',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <CheckCircle2 size={14} />
                  <span>{order.status}</span>
                </span>
              </div>

              {(order.courierName || order.trackingNumber) && (
                <div style={{ marginBottom: '12px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {order.courierName && (
                    <>
                      <strong>Courier:</strong> {order.courierName}
                    </>
                  )}
                  {order.courierName && order.trackingNumber && ' • '}
                  {order.trackingNumber && (
                    <>
                      <strong>Tracking number:</strong> {order.trackingNumber}
                    </>
                  )}
                </div>
              )}

              <div style={{ marginBottom: '16px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                <strong>Recipient:</strong> {order.customerName} •{' '}
                <span>{order.shippingAddress.addressLine1}, {order.shippingAddress.city} — {order.shippingAddress.postalCode}</span>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '12px' }}>
                  Ordered Items:
                </h4>
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.9rem',
                      padding: '8px 0',
                      borderBottom: '1px dashed var(--border-light)',
                    }}
                  >
                    <div>
                      <strong>{item.productName}</strong>
                      <span style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {item.packType} × {item.quantity}
                      </span>
                    </div>
                    <span>₹{item.totalPrice.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              <div
                style={{
                  background: 'var(--bg-surface)',
                  padding: '16px',
                  borderRadius: '8px',
                  fontSize: '0.88rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span>Subtotal:</span>
                  <strong>₹{order.subtotal.toLocaleString('en-IN')}</strong>
                </div>
                {order.discountAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', color: '#166534' }}>
                    <span>Coupon Discount:</span>
                    <strong>-₹{order.discountAmount.toLocaleString('en-IN')}</strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span>Delivery Fee:</span>
                  <strong>{order.shippingFee === 0 ? 'FREE' : `₹${order.shippingFee}`}</strong>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderTop: '1px solid var(--border-light)',
                    paddingTop: '8px',
                    marginTop: '8px',
                    fontSize: '1.05rem',
                    fontWeight: 800,
                  }}
                >
                  <span>
                    {order.paymentStatus === 'PAID'
                      ? 'Total Paid:'
                      : order.paymentMethod === 'COD'
                        ? 'Total Payable on Delivery:'
                        : 'Amount Due (payment not completed):'}
                  </span>
                  <span style={{ color: '#166534' }}>₹{order.totalAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
