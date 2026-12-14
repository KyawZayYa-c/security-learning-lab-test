import './globals.css';
import Link from 'next/link';
import SidebarNav from '@/components/layout/SidebarNav';
import { LABS } from '@/content/labs';
import { apiGet } from '@/lib/api';

export const metadata = {
  title: {
    default: 'Security Testing Playground',
    template: '%s · Security Testing Playground',
  },
  description:
    'A local-only application you can attack: real Express and MySQL routes with vulnerable and secure implementations.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b1224',
};

export default async function RootLayout({ children }) {
  const meta = await apiGet('/api/meta');
  const apiOnline = meta.ok;
  const vulnerableEnabled = Boolean(meta.data?.vulnerableEnabled);

  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>

        <div className="app-shell">
          <aside className="sidebar">
            <Link href="/" className="brand">
              <span className="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 32 32" width="22" height="22">
                  <path
                    d="M16 3 27 7v7.5c0 6.6-4.4 11.7-11 13.5C9.4 26.2 5 21.1 5 14.5V7l11-4Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="m11.5 15.5 3 3 6-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="brand-text">
                <strong>SEC<span className="brand-slash">{'//'}</span>LAB</strong>
                <small>Vulnerability playground</small>
              </span>
            </Link>

            <SidebarNav labs={LABS} />

            <div className="sidebar-foot">
              <span className="local-dot" aria-hidden="true" />
              <div>
                <strong>Local-only lab</strong>
                <span>127.0.0.1 · dummy data</span>
              </div>
            </div>
          </aside>

          <div className="content">
            <header className="topbar">
              <div className="topbar-note">
                <span className="topbar-kicker">Local playground</span>
                <span className="topbar-sub">Attack your own application on loopback only.</span>
              </div>

              <div className="status-row">
                <span className="pill pill-danger">LOCAL ONLY</span>
                <span className={`pill ${apiOnline ? 'pill-ok' : 'pill-warn'}`}>
                  {apiOnline ? 'API online' : 'API offline'}
                </span>
                {apiOnline ? (
                  <span className={`pill ${vulnerableEnabled ? 'pill-warn' : 'pill-muted'}`}>
                    {vulnerableEnabled ? 'Vulnerable ON' : 'Vulnerable OFF'}
                  </span>
                ) : null}
              </div>
            </header>

            <main id="main" className="main">
              {children}
            </main>

            <footer className="footer">
              <span>Security Testing Playground · local only</span>
              <span>Dummy data only. Built for local learning.</span>
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
