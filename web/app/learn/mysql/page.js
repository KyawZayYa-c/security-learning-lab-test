import Link from 'next/link';

export const metadata = {
  title: 'MySQL and prepared statements',
};

export default function MySqlLessonPage() {
  return (
    <div className="page">
      <header className="learn-hero">
        <p className="eyebrow">Learn · data layer</p>
        <h1>MySQL and prepared statements</h1>
        <p>
          The Express API is the only component that talks to MySQL. It connects with{' '}
          <code>mysql2</code> over a connection pool, sends SQL, and turns rows into JSON. This page
          explains that path and why parameterized queries are the core defence in Lab 01.
        </p>
        <p className="hero-note">
          MongoDB is not used here. A relational database matches the dummy accounts and lab tables,
          and MySQL is already installed on this machine.
        </p>
      </header>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">01</span>
          <h2>How the backend reaches MySQL</h2>
        </div>
        <div className="prose">
          <div className="diagram" aria-label="Request to database flow">
            <span className="diagram-node">Browser</span>
            <span className="flow-arrow">→</span>
            <span className="diagram-node">Next.js UI :3000</span>
            <span className="flow-arrow">→</span>
            <span className="diagram-node">Express :4000</span>
            <span className="flow-arrow">→</span>
            <span className="diagram-node">mysql2 pool</span>
            <span className="flow-arrow">→</span>
            <span className="diagram-node is-good">MySQL security_lab</span>
          </div>
          <p>
            Credentials live in <code>server/.env</code>, never in source code. The pool opens a
            small number of reusable connections and hands one to each query, so requests do not pay
            the cost of a new TCP and login handshake every time.
          </p>
          <p className="burmese-note" lang="my">
            ဆာဗာသည် mysql2 connection pool ဖြင့် MySQL နှင့် ချိတ်ဆက်သည်။ ချိတ်ဆက်မှု
            အချက်အလက်များကို <code>.env</code> ထဲတွင်သာ ထားသည်။
          </p>

          <div className="code-block">
            <div className="code-block-head">
              <span>server/src/db/pool.js</span>
              <span>mysql2/promise</span>
            </div>
            <pre>{`import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

export const pool = mysql.createPool({
  host: env.dbHost,
  port: env.dbPort,
  user: env.dbUser,
  password: env.dbPassword,
  database: env.dbName,
  waitForConnections: true,
  connectionLimit: 5,
  charset: 'utf8mb4',
  dateStrings: true,
  multipleStatements: false, // one statement per call, defence in depth
});`}</pre>
          </div>

          <p className="fine-print">
            <code>multipleStatements: false</code> means a payload cannot append{' '}
            <code>; DROP TABLE ...</code> and have MySQL run it as a second statement. It is a second
            line of defence — parameterization is the first.
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">02</span>
          <h2>query() vs execute(): string building vs parameters</h2>
        </div>
        <div className="prose">
          <p>
            <code>pool.query()</code> sends the SQL text you built. If you concatenate a username
            into it, MySQL cannot tell your code apart from the user&apos;s text.{' '}
            <code>pool.execute()</code> sends the SQL with <code>?</code> placeholders and the values
            separately. mysql2 uses a server-side prepared statement: MySQL parses and plans the
            statement first, then binds the values as data.
          </p>

          <div className="compare-grid">
            <div className="compare-card compare-bad">
              <h3>Vulnerable</h3>
              <p>Input becomes SQL syntax.</p>
              <div className="code-block">
                <pre>{`const sql =
  "SELECT * FROM lab01_users " +
  "WHERE username = '" + username + "' " +
  "AND password_plain = '" + password + "'";

const [rows] = await pool.query(sql);`}</pre>
              </div>
            </div>
            <div className="compare-card compare-good">
              <h3>Secure</h3>
              <p>Input stays data, whatever it contains.</p>
              <div className="code-block">
                <pre>{`const sql =
  "SELECT id, username, role " +
  "FROM lab01_users " +
  "WHERE username = ? AND password_plain = ?";

const [rows] = await pool.execute(sql, [username, password]);`}</pre>
              </div>
            </div>
          </div>

          <p className="burmese-note" lang="my">
            <code>?</code> နေရာတွင် တန်ဖိုးများကို သီးခြား ပို့သည်။ ထို့ကြောင့် quote သို့မဟုတ်
            <code>--</code> ပါလာသော်လည်း SQL အမိန့်အဖြစ် မပြောင်းနိုင်ပါ။
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">03</span>
          <h2>Why a prepared statement stops injection</h2>
        </div>
        <div className="prose">
          <p>
            With string concatenation the database receives one string and must guess where the
            code ends and the value begins. A single quote inside the username ends the literal
            early, and the rest is read as SQL. That is how{' '}
            <code>&apos; OR &apos;1&apos;=&apos;1&apos; --</code> changes a login check.
          </p>
          <p>
            With a prepared statement the template is fixed:{' '}
            <code>WHERE username = ? AND password = ?</code>. The value is bound to the placeholder
            after parsing, so quotes remain characters inside the value. There is no position where
            user text can become a keyword, operator, or comment.
          </p>

          <div className="diagram" aria-label="Prepared statement phases">
            <span className="diagram-node">SQL template with ?</span>
            <span className="flow-arrow">→</span>
            <span className="diagram-node">MySQL parses and plans</span>
            <span className="flow-arrow">→</span>
            <span className="diagram-node is-good">Values bound as data</span>
          </div>

          <p className="fine-print">
            Parameterization is not escaping and not input filtering. You still validate types and
            lengths (Lab 02), but you never rely on validation to make concatenation safe.
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">04</span>
          <h2>The lab database shape</h2>
        </div>
        <div className="prose">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Area</th>
                  <th>Objects</th>
                  <th>Purpose</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Accounts</td>
                  <td><code>lab01_users</code>, <code>lab06_users</code></td>
                  <td>Dummy credentials for SQLi and authorization labs.</td>
                </tr>
                <tr>
                  <td>Content</td>
                  <td><code>lab02_registrations</code>, <code>lab04_comments</code></td>
                  <td>Validation and XSS experiments.</td>
                </tr>
                <tr>
                  <td>Files</td>
                  <td><code>lab03_files</code></td>
                  <td>Metadata only; file bytes live outside the web root.</td>
                </tr>
                <tr>
                  <td>Privacy</td>
                  <td><code>lab06_profiles</code>, <code>lab07_accounts</code>, <code>lab07_secrets</code></td>
                  <td>IDOR targets and plaintext-versus-protected comparisons.</td>
                </tr>
                <tr>
                  <td>Progress</td>
                  <td><code>lab_progress</code></td>
                  <td>One row per completed lab, shown on the dashboard.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p>
            The application uses a dedicated <code>lab_app</code> account with rights on{' '}
            <code>security_lab</code> only. That is least privilege: a bug in the API cannot read
            other schemas or manage users.
          </p>
          <p className="burmese-note" lang="my">
            <code>lab_app</code> သည် ဤ database အတွက်သာ ခွင့်ပြုချက် ရှိသည်။ အခြား schema များကို
            မဖတ်နိုင်ပါ။
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">05</span>
          <h2>SQL versus NoSQL, briefly</h2>
        </div>
        <div className="prose">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Aspect</th>
                  <th>MySQL (relational)</th>
                  <th>MongoDB (document)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Structure</td>
                  <td>Tables, rows, typed columns, foreign keys.</td>
                  <td>Collections of flexible JSON-like documents.</td>
                </tr>
                <tr>
                  <td>Query language</td>
                  <td>SQL with joins and transactions.</td>
                  <td>JSON-style filters; limited joins.</td>
                </tr>
                <tr>
                  <td>Schema</td>
                  <td>Declared up front and enforced.</td>
                  <td>Flexible; enforced only by application code.</td>
                </tr>
                <tr>
                  <td>Best fit here</td>
                  <td>Dummy accounts, fixed lab tables, simple progress rows.</td>
                  <td>Not used — nothing in this lab needs documents.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            NoSQL does not remove injection risk. A document query built from user strings can still
            change its meaning. The fix is the same principle: keep code and data separate.
          </p>
          <p className="burmese-note" lang="my">
            NoSQL တွင်လည်း ထည့်သွင်းဒေတာကို query အဖြစ် ပေါင်းစပ်မိပါက အန္တရာယ်ရှိသည်။
            code နှင့် data ကို ခွဲထားရမည်။
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">06</span>
          <h2>Check the connection yourself</h2>
        </div>
        <div className="prose">
          <div className="code-block">
            <div className="code-block-head">
              <span>terminal</span>
              <span>local only</span>
            </div>
            <pre>{`# API health includes a real database ping
curl http://127.0.0.1:4000/api/health

# Direct client check (password comes from your own .env)
mysql -u lab_app -p -h 127.0.0.1 security_lab -e "SELECT COUNT(*) FROM lab01_users;"`}</pre>
          </div>
          <p>
            A healthy response reports <code>database.code: &quot;OK&quot;</code>. An access-denied
            error almost always means the password in <code>server/.env</code> does not match the one
            used when running <code>database/setup.sql</code>.
          </p>
          <p className="fine-print">
            Never paste real passwords into chat, source files, or screenshots. This lab only needs
            dummy credentials stored locally.
          </p>
        </div>
      </section>

      <nav className="lab-pager" aria-label="Lesson navigation">
        <Link href="/learn/cors" className="pager-link">
          <span>← Previous</span>
          <strong>CORS and the same-origin policy</strong>
        </Link>
        <Link href="/learn/glossary" className="pager-link pager-next">
          <span>Next lesson →</span>
          <strong>Glossary</strong>
        </Link>
      </nav>
    </div>
  );
}
