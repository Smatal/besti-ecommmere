'use client';

import { useEffect } from 'react';
import { useCart } from '@/frontend/context/CartContext';

/** Opens a product's popup when the page is reached through its own link (/products/<id>). */
export function OpenProductOnLoad({ id }: { id: string }) {
  const { openPdp } = useCart();
  useEffect(() => {
    openPdp(id, { updateUrl: false });
    // Only on first load of this link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return null;
}
