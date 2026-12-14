import Link from 'next/link';

export const metadata = {
  title: 'Not found',
};

export default function NotFound() {
  return (
    <div className="not-found">
      <span className="not-found-code">404</span>
      <h1>That page is not part of the lab</h1>
      <p>
        The link may be mistyped. The seven scheduled labs and three learning pages exist; Labs 01–02
        have the interactive studio, and the rest keep their reading shell until their phase.
      </p>
      <Link href="/" className="button button-primary">
        Back to the dashboard
      </Link>
    </div>
  );
}
