'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

function isActive(pathname, href) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function SidebarNav({ labs }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="side-nav"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="nav-toggle-icon" aria-hidden="true">
          {open ? '\u2715' : '\u2630'}
        </span>
        {open ? 'Close' : 'Menu'}
      </button>

      <nav
        id="side-nav"
        className={`side-nav ${open ? 'is-open' : ''}`.trim()}
        aria-label="Primary"
        onClick={(event) => {
          if (event.target.closest('a')) setOpen(false);
        }}
      >
        <div className="side-group">
          <p className="side-label">Playground</p>
          <Link
            href="/login"
            className={`side-link ${isActive(pathname, '/login') ? 'is-active' : ''}`}
          >
            <span className="side-icon" aria-hidden="true">→</span>
            Sign in
          </Link>
          <Link
            href="/dashboard"
            className={`side-link ${isActive(pathname, '/dashboard') ? 'is-active' : ''}`}
          >
            <span className="side-icon" aria-hidden="true">▣</span>
            My dashboard
          </Link>
        </div>

        <div className="side-group">
          <p className="side-label">Overview</p>
          <Link href="/" className={`side-link ${isActive(pathname, '/') ? 'is-active' : ''}`}>
            <span className="side-icon" aria-hidden="true">◈</span>
            Dashboard
          </Link>
        </div>

        <div className="side-group">
          <p className="side-label">Labs</p>
          {labs.map((lab) => {
            const href = `/labs/${lab.slug}`;
            return (
              <Link
                key={lab.id}
                href={href}
                className={`side-link ${isActive(pathname, href) ? 'is-active' : ''}`}
              >
                <span className="side-num" aria-hidden="true">{lab.number}</span>
                <span className="side-text">{lab.title.en}</span>
              </Link>
            );
          })}
        </div>

        <div className="side-group">
          <p className="side-label">Learn</p>
          <Link
            href="/learn/cors"
            className={`side-link ${isActive(pathname, '/learn/cors') ? 'is-active' : ''}`}
          >
            <span className="side-icon" aria-hidden="true">↔</span>
            CORS
          </Link>
          <Link
            href="/learn/mysql"
            className={`side-link ${isActive(pathname, '/learn/mysql') ? 'is-active' : ''}`}
          >
            <span className="side-icon" aria-hidden="true">▤</span>
            MySQL &amp; prepared statements
          </Link>
          <Link
            href="/learn/glossary"
            className={`side-link ${isActive(pathname, '/learn/glossary') ? 'is-active' : ''}`}
          >
            <span className="side-icon" aria-hidden="true">Aa</span>
            Glossary
          </Link>
        </div>
      </nav>
    </>
  );
}
