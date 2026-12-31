'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useCatalog } from '@/frontend/context/CatalogContext';
import { useCart } from '@/frontend/context/CartContext';
import { Sparkles, Target, Droplets, Feather, Scale, Eye, Leaf } from 'lucide-react';
import {
  ROUTINE_CONCERNS,
  ROUTINE_SKIN_TYPES,
  ROUTINE_GUIDANCE,
  getRoutine,
  RoutineStep,
} from '@/shared/data/routine-matrix';
import { sized } from '@/frontend/lib/image';

type SkinType = (typeof ROUTINE_SKIN_TYPES)[number]['id'];

const AREA_GROUPS: { area: 'face' | 'eye' | 'hair'; title: string; icon: React.ReactNode }[] = [
  { area: 'face', title: 'Face care', icon: <Sparkles size={14} strokeWidth={2} /> },
  { area: 'eye', title: 'Under-eye care', icon: <Eye size={14} strokeWidth={2} /> },
  { area: 'hair', title: 'Scalp & hair care', icon: <Leaf size={14} strokeWidth={2} /> },
];

const SKIN_ICONS: Record<SkinType, React.ReactNode> = {
  'dry-sensitive': <Feather size={15} strokeWidth={2} style={{ color: 'var(--ink-soft)', flexShrink: 0 }} />,
  oily: <Droplets size={15} strokeWidth={2} style={{ color: 'var(--ink-soft)', flexShrink: 0 }} />,
  combination: <Scale size={15} strokeWidth={2} style={{ color: 'var(--ink-soft)', flexShrink: 0 }} />,
};

export function RoutineFinderSection() {
  const { getProductById } = useCatalog();
  const { openPdp, addToCart } = useCart();
  const [activeMenu, setActiveMenu] = useState<'concern' | 'skintype' | null>(null);

  const [concernId, setConcernId] = useState(ROUTINE_CONCERNS[0].id);
  const [skinType, setSkinType] = useState<SkinType>('dry-sensitive');
  const [results, setResults] = useState<RoutineStep[] | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const concern = ROUTINE_CONCERNS.find((c) => c.id === concernId) ?? ROUTINE_CONCERNS[0];
  const skinTypeApplies = !concern.routines.all;
  const skinLabel = skinTypeApplies
    ? ROUTINE_SKIN_TYPES.find((s) => s.id === skinType)?.label
    : concern.area === 'hair'
      ? 'All hair types'
      : 'All skin types';

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const toggleDropdown = (menu: 'concern' | 'skintype', e: React.MouseEvent) => {
    e.stopPropagation();
    if (menu === 'skintype' && !skinTypeApplies) return;
    setActiveMenu((prev) => (prev === menu ? null : menu));
  };

  const pickConcern = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConcernId(id);
    setResults(null);
    setActiveMenu(null);
  };

  const pickSkinType = (id: SkinType, e: React.MouseEvent) => {
    e.stopPropagation();
    setSkinType(id);
    setResults(null);
    setActiveMenu(null);
  };

  const steps = results ?? [];
  const available = steps
    .map((s) => (s.productId ? getProductById(s.productId) : undefined))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <section className="container routine-finder-section" id="routineFinder" ref={containerRef}>
      <div className="routine-finder-box">
        <div className="finder-header">
          <h3 className="finder-main-title">Not Sure Where to Start? Let&apos;s Make This Easy.</h3>
          <p className="finder-main-sub">
            Pick your concern and skin type to get the BestieCares combination recommended for it
          </p>
        </div>

        <div className="segmented-finder-bar">
          {/* Concern */}
          <div
            className={`finder-segment ${activeMenu === 'concern' ? 'active' : ''}`}
            onClick={(e) => toggleDropdown('concern', e)}
          >
            <span className="segment-label">CONCERN</span>
            <div className="segment-trigger">
              <span className="segment-val-text">{concern.label}</span>
              <span className="segment-chevron">▾</span>
            </div>

            <div
              className={`custom-dropdown-menu ${activeMenu === 'concern' ? 'active' : ''}`}
              style={{ maxHeight: '340px', overflowY: 'auto' }}
            >
              {AREA_GROUPS.map((group) => (
                <React.Fragment key={group.area}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '10px 14px 4px',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: 'var(--ink-soft)',
                    }}
                  >
                    {group.icon}
                    {group.title}
                  </div>
                  {ROUTINE_CONCERNS.filter((c) => c.area === group.area).map((c) => (
                    <div
                      key={c.id}
                      className={`dropdown-item ${concernId === c.id ? 'active' : ''}`}
                      onClick={(e) => pickConcern(c.id, e)}
                    >
                      <span className="item-text">{c.label}</span>
                      <span className="item-check">✓</span>
                    </div>
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="segment-divider"></div>

          {/* Skin type */}
          <div
            className={`finder-segment ${activeMenu === 'skintype' ? 'active' : ''}`}
            onClick={(e) => toggleDropdown('skintype', e)}
            style={skinTypeApplies ? undefined : { cursor: 'default', opacity: 0.75 }}
          >
            <span className="segment-label">{concern.area === 'hair' ? 'HAIR TYPE' : 'SKIN TYPE'}</span>
            <div className="segment-trigger">
              <span className="segment-val-text">{skinLabel}</span>
              {skinTypeApplies && <span className="segment-chevron">▾</span>}
            </div>

            <div className={`custom-dropdown-menu ${activeMenu === 'skintype' ? 'active' : ''}`}>
              {ROUTINE_SKIN_TYPES.map((s) => (
                <div
                  key={s.id}
                  className={`dropdown-item ${skinType === s.id ? 'active' : ''}`}
                  onClick={(e) => pickSkinType(s.id, e)}
                >
                  <span className="item-text" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    {SKIN_ICONS[s.id]}
                    <span>{s.label}</span>
                  </span>
                  <span className="item-check">✓</span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-finder-action"
            onClick={() => setResults(getRoutine(concernId, skinType))}
          >
            FIND WHAT WORKS →
          </button>
        </div>

        {results !== null && (
          <div className="finder-result-box" style={{ display: 'block' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
                marginBottom: '14px',
              }}
            >
              <h4
                style={{
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Target size={17} strokeWidth={2} style={{ color: 'var(--ink-soft)' }} />
                <span>
                  {concern.label} · {skinLabel}
                </span>
              </h4>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                {available.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-dark"
                    style={{ padding: '8px 16px', fontSize: '0.82rem' }}
                    onClick={() => available.forEach((p) => addToCart(p.id))}
                  >
                    + Add All {available.length} to Cart
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setResults(null)}
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    border: 'none',
                    background: 'none',
                  }}
                >
                  Clear Results
                </button>
              </div>
            </div>

            <div className="finder-results-grid">
              {steps.map((step, i) => {
                const p = step.productId ? getProductById(step.productId) : undefined;
                if (!p) {
                  return (
                    <div className="finder-result-card" key={`missing-${i}`}>
                      <div className="result-card-info">
                        <span className="result-badge">COMING SOON</span>
                        <h5 className="result-title">{step.label ?? 'Product'}</h5>
                        {step.note && <p className="result-desc">{step.note}</p>}
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="finder-result-card" key={p.id}>
                    <img
                      src={sized(p.image, 384)}
                      alt={p.name}
                      loading="lazy"
                      decoding="async"
                      className="result-card-img"
                      onClick={() => openPdp(p.id)}
                      style={{ cursor: 'pointer' }}
                    />
                    <div className="result-card-info">
                      <span className="result-badge">STEP {i + 1}</span>
                      <h5 className="result-title" onClick={() => openPdp(p.id)} style={{ cursor: 'pointer' }}>
                        {p.name}
                      </h5>
                      <p className="result-desc">{step.note ? `Use: ${step.note}` : p.subtitle}</p>
                      <div className="result-price-row">
                        <span className="result-price">₹{p.singlePrice}</span>
                        <span className="result-mrp">₹{p.singleMrp}</span>
                      </div>
                    </div>
                    <button className="btn btn-dark result-add-btn" onClick={() => addToCart(p.id)}>
                      + Add to Routine
                    </button>
                  </div>
                );
              })}
            </div>

            <p style={{ marginTop: '14px', fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>
              {ROUTINE_GUIDANCE}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
