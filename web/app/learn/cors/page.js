import Link from 'next/link';

export const metadata = {
  title: 'CORS and the same-origin policy',
};

export default function CorsLessonPage() {
  return (
    <div className="page">
      <header className="learn-hero">
        <p className="eyebrow">Learn · browser security</p>
        <h1>CORS and the same-origin policy</h1>
        <p>
          This lab runs two apps: Next.js on <code>http://localhost:3000</code> and Express on{' '}
          <code>http://127.0.0.1:4000</code>. To the browser those are different origins, so every
          API call is a cross-origin request. CORS is how Express tells the browser which origins it
          is willing to answer.
        </p>
        <p className="hero-note">
          CORS is a browser rule, not a server firewall. It protects users from other websites; it
          does not replace authentication or authorization in your API.
        </p>
      </header>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">01</span>
          <h2>What the same-origin policy does</h2>
        </div>
        <div className="prose">
          <p>
            A browser origin is the combination of scheme, host, and port. Two pages share an origin
            only when all three match exactly. The browser uses this rule to stop a page on one site
            from silently reading data from another site using the visitor&apos;s cookies.
          </p>
          <p className="burmese-note" lang="my">
            Origin ဆိုသည်မှာ scheme, host နှင့် port သုံးခုစလုံး တူညီမှသာ တစ်ခုတည်းဖြစ်သည်။
            မတူသော origin များအကြား ဒေတာဖတ်ခြင်းကို browser က ကန့်သတ်သည်။
          </p>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>URL A</th>
                  <th>URL B</th>
                  <th>Same origin?</th>
                  <th>Why</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>http://localhost:3000</code></td>
                  <td><code>http://localhost:3000/labs/sqli</code></td>
                  <td>Yes</td>
                  <td>Same scheme, host, and port. The path does not matter.</td>
                </tr>
                <tr>
                  <td><code>http://localhost:3000</code></td>
                  <td><code>http://127.0.0.1:4000</code></td>
                  <td>No</td>
                  <td>Different host and port. This is our API call.</td>
                </tr>
                <tr>
                  <td><code>http://localhost:3000</code></td>
                  <td><code>https://localhost:3000</code></td>
                  <td>No</td>
                  <td>Different scheme (http vs https).</td>
                </tr>
                <tr>
                  <td><code>http://localhost:3000</code></td>
                  <td><code>http://localhost:4000</code></td>
                  <td>No</td>
                  <td>Same host, different port.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="fine-print">
            Note that <code>localhost</code> and <code>127.0.0.1</code> are different hosts even
            though they reach the same machine. That is why the API allowlist contains both.
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">02</span>
          <h2>How a cross-origin request works here</h2>
        </div>
        <div className="prose">
          <div className="diagram" aria-label="CORS request flow">
            <span className="diagram-node">Next.js :3000</span>
            <span className="flow-arrow">→</span>
            <span className="diagram-node">POST /api/labs/.../login</span>
            <span className="flow-arrow">→</span>
            <span className="diagram-node">Express :4000 checks Origin</span>
            <span className="flow-arrow">→</span>
            <span className="diagram-node is-good">Allow-Origin: http://localhost:3000</span>
          </div>
          <p>
            A <strong>simple request</strong> (GET, or POST with a simple content type) is sent
            immediately. The browser then blocks the JavaScript from reading the response unless
            Express includes a matching <code>Access-Control-Allow-Origin</code> header.
          </p>
          <p>
            A <strong>preflighted request</strong> — for example a POST with{' '}
            <code>Content-Type: application/json</code>, or any request with custom headers — is
            announced first with an <code>OPTIONS</code> request. The browser asks &quot;may I send
            this?&quot; and Express answers with allowed methods and headers. Only then is the real
            request sent. Our lab uses JSON bodies, so preflight is part of normal operation.
          </p>
          <p className="burmese-note" lang="my">
            JSON body ပါသော POST များအတွက် browser က OPTIONS ဖြင့် အရင်မေးမြန်းသည်။
            Express က ခွင့်ပြုထားသော origin ဖြစ်မှသာ တကယ့် request ကို ပို့သည်။
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">03</span>
          <h2>What the response headers mean</h2>
        </div>
        <div className="prose">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Header</th>
                  <th>Meaning</th>
                  <th>In this lab</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>Access-Control-Allow-Origin</code></td>
                  <td>Which origin may read the response. A single origin, or <code>*</code> for public data.</td>
                  <td>Exactly <code>http://localhost:3000</code> or <code>http://127.0.0.1:3000</code>.</td>
                </tr>
                <tr>
                  <td><code>Access-Control-Allow-Credentials</code></td>
                  <td>Whether the browser may attach cookies. Wildcard origin is forbidden with credentials.</td>
                  <td><code>false</code> — the lab uses no cookie sessions.</td>
                </tr>
                <tr>
                  <td><code>Access-Control-Allow-Methods</code></td>
                  <td>Methods accepted during preflight.</td>
                  <td>GET, POST, OPTIONS.</td>
                </tr>
                <tr>
                  <td><code>Vary: Origin</code></td>
                  <td>Tells caches the response depends on the caller&apos;s Origin.</td>
                  <td>Set by the CORS middleware so responses are not mixed up.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3>Vulnerable pattern versus secure pattern</h3>
          <div className="compare-grid">
            <div className="compare-card compare-bad">
              <h3>Over-permissive</h3>
              <p>
                Reflecting any origin, or combining a wildcard with credentials, lets any website
                call your API with the visitor&apos;s session.
              </p>
            </div>
            <div className="compare-card compare-good">
              <h3>Exact allowlist</h3>
              <p>
                Only the two local frontend origins are accepted. Anything else gets a 403 with{' '}
                <code>CORS_ORIGIN_DENIED</code> and no allow header.
              </p>
            </div>
          </div>

          <div className="code-block">
            <div className="code-block-head">
              <span>server/src/app.js — allowlist callback</span>
              <span>secure</span>
            </div>
            <pre>{`const corsOptions = {
  origin(origin, callback) {
    // Same-origin or curl has no Origin header; only our own pages send one.
    if (!origin) return callback(null, true);
    if (env.corsOrigins.includes(origin)) return callback(null, true);
    return callback(new HttpError(403, 'CORS_ORIGIN_DENIED', 'Origin not allowed.'));
  },
  credentials: false,          // no cookies cross origins in this lab
  methods: ['GET', 'POST', 'OPTIONS'],
};`}</pre>
          </div>
          <p className="burmese-note" lang="my">
            Origin ကို စာရင်းနှင့် တိုက်စစ်ပြီးမှ ခွင့်ပြုသည်။ <code>*</code> ဖြင့် အားလုံးကို
            မဖွင့်ပါ။
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">04</span>
          <h2>Why CORS is not authentication</h2>
        </div>
        <div className="prose">
          <p>
            CORS is enforced by browsers. A script, <code>curl</code>, or a mobile app can read any
            response it receives and can send any Origin value it likes. If an endpoint returns
            another user&apos;s data, CORS will not stop a direct client from collecting it.
          </p>
          <p>
            That is why Lab 06 checks ownership and role on the server for every record. Access
            control belongs in the API; CORS only limits what <em>web pages</em> may read.
          </p>
          <p className="burmese-note" lang="my">
            CORS သည် browser အတွက် ကာကွယ်မှုသာဖြစ်သည်။ ဆာဗာဘက်တွင် authentication နှင့်
            authorization ကို သီးခြား စစ်ဆေးရမည်။
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">05</span>
          <h2>Try it locally</h2>
        </div>
        <div className="prose">
          <p>With the API running, compare an allowed and a denied origin:</p>
          <div className="code-block">
            <div className="code-block-head">
              <span>terminal</span>
              <span>observed responses</span>
            </div>
            <pre>{`# Allowed: includes Access-Control-Allow-Origin
curl -i http://127.0.0.1:4000/api/meta \\
  -H "Origin: http://localhost:3000"

# Denied: 403 CORS_ORIGIN_DENIED, no allow header
curl -i http://127.0.0.1:4000/api/meta \\
  -H "Origin: http://evil.example"`}</pre>
          </div>
          <p>
            The second request proves the allowlist. The first proves the frontend can read the
            response. Both are also covered by the API tests in <code>server/tests</code>.
          </p>
          <p className="fine-print">
            The API additionally rejects non-loopback addresses and unexpected Host headers, so even
            a misconfigured CORS rule cannot be reached from another machine.
          </p>
        </div>
      </section>

      <nav className="lab-pager" aria-label="Lesson navigation">
        <Link href="/" className="pager-link">
          <span>← Back</span>
          <strong>Dashboard</strong>
        </Link>
        <Link href="/learn/mysql" className="pager-link pager-next">
          <span>Next lesson →</span>
          <strong>MySQL and prepared statements</strong>
        </Link>
      </nav>
    </div>
  );
}
