import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FlagsProvider, useFlags } from '../src/flags.tsx';
import { AuthProvider } from '../src/auth.tsx';
import { stubFetch } from './helpers.ts';

vi.mock('../src/remotes.ts', () => ({
  CatalogPage: () => <p>catalog remote</p>,
  CartPage: () => <p>cart remote</p>,
  AccountPage: () => <p>account remote</p>,
  CheckoutPage: () => <p>checkout remote</p>,
}));
const { App } = await import('../src/App.tsx');

function Probe() {
  const { flags, ready } = useFlags();
  return <p>{ready ? 'ready' : 'waiting'} {JSON.stringify(flags)}</p>;
}

describe('FlagsProvider', () => {
  it('reads GET /flags once and exposes the answer', async () => {
    const calls = stubFetch({ 'GET /flags': () => ({ body: { 'checkout.v2': true } }) });
    render(<FlagsProvider><Probe /></FlagsProvider>);
    expect(screen.getByText(/waiting/)).toBeTruthy();
    expect(await screen.findByText('ready {"checkout.v2":true}')).toBeTruthy();
    expect(calls).toHaveLength(1);
  });

  it('falls back to no flags when the gateway fails or answers an error', async () => {
    stubFetch({ 'GET /flags': () => ({ status: 503, body: {} }) });
    const first = render(<FlagsProvider><Probe /></FlagsProvider>);
    expect(await screen.findByText('ready {}')).toBeTruthy();
    first.unmount();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    render(<FlagsProvider><Probe /></FlagsProvider>);
    expect(await screen.findByText('ready {}')).toBeTruthy();
  });

  it('outside a provider there are no flags and nothing waits', () => {
    render(<Probe />);
    expect(screen.getByText('ready {}')).toBeTruthy();
  });
});

describe('App header', () => {
  const renderApp = () => render(<MemoryRouter><FlagsProvider><AuthProvider><App /></AuthProvider></FlagsProvider></MemoryRouter>);

  it('shows a Checkout link only when checkout.v2 is on', async () => {
    stubFetch({ 'GET /flags': () => ({ body: { 'checkout.v2': true } }) });
    renderApp();
    expect(await screen.findByRole('link', { name: 'Checkout' })).toBeTruthy();
  });

  it('hides it when the flag is off or missing: the host defaults to off', async () => {
    stubFetch({ 'GET /flags': () => ({ body: {} }) });
    renderApp();
    await screen.findByText('Cart (0)');
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByRole('link', { name: 'Checkout' })).toBeNull();
  });
});
