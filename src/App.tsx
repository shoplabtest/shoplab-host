import { DEFAULT_CURRENCY, Toast } from '@shoplab/ui-kit';
import { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.tsx';
import { onCartUpdated } from './bus.ts';
import { useFlags } from './flags.tsx';
import { RemoteBoundary } from './RemoteBoundary.tsx';
import { AccountPage, CartPage, CatalogPage, CheckoutPage } from './remotes.ts';

export function App() {
  const { user, logout } = useAuth();
  const { flags } = useFlags();
  const [cartCount, setCartCount] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => onCartUpdated(({ count }) => setCartCount(count)), []);
  const onAddToCart = useCallback((productId: string) => setNotice(`Added ${productId} to your cart`), []);

  return (
    <>
      <header>
        <nav>
          <Link to="/">Shop</Link> <Link to="/cart">Cart ({cartCount})</Link>{' '}
          {(flags['checkout.v2'] ?? false) && <><Link to="/checkout">Checkout</Link>{' '}</>}
          {user ? <button onClick={() => void logout()}>Log out</button> : <Link to="/account">Log in</Link>}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<RemoteBoundary name="Catalog"><CatalogPage onAddToCart={onAddToCart} currency={DEFAULT_CURRENCY} /></RemoteBoundary>} />
          <Route path="/cart" element={<RemoteBoundary name="Cart"><CartPage /></RemoteBoundary>} />
          <Route path="/account/*" element={<RemoteBoundary name="Account"><AccountPage /></RemoteBoundary>} />
          <Route path="/checkout/*" element={<RemoteBoundary name="Checkout"><CheckoutPage /></RemoteBoundary>} />
        </Routes>
      </main>
      {notice && <Toast kind="success" message={notice} onDismiss={() => setNotice(null)} />}
    </>
  );
}
