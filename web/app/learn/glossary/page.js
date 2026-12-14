import Link from 'next/link';

export const metadata = {
  title: 'Glossary',
};

const SECTIONS = [
  {
    title: 'General security',
    terms: [
      ['Vulnerability', 'အားနည်းချက်', 'A weakness that can be misused to make a system behave incorrectly or unsafely.', 'All labs'],
      ['Exploit', 'အားနည်းချက်ကို အသုံးချတိုက်ခိုက်မှု', 'The action or input that takes advantage of a vulnerability.', 'All labs'],
      ['Payload', 'တိုက်ခိုက်ရာတွင် ပို့ဆောင်သော ဒေတာ', 'The crafted input that carries the attack.', '01, 04'],
      ['Threat model', 'အန္တရာယ် ခန့်မှန်းချက်', 'A written list of what could go wrong, who could cause it, and what protects against it.', 'Docs'],
      ['Attack surface', 'တိုက်ခိုက်နိုင်သော မျက်နှာပြင်', 'Every input, endpoint, and file that an attacker can reach.', 'Docs'],
      ['Defence in depth', 'အလွှာဆင့် ကာကွယ်မှု', 'Several independent protections, so one failure does not sink the system.', 'All labs'],
      ['Least privilege', 'လိုအပ်သလောက်သာ ခွင့်ပြုခြင်း', 'Give a user or process only the permissions it truly needs.', 'Database'],
      ['Rate limiting', 'တောင်းဆိုမှု အရေအတွက် ကန့်သတ်ခြင်း', 'Limiting how many requests a client may make in a time window.', 'Server'],
    ],
  },
  {
    title: 'Authentication and authorization',
    terms: [
      ['Authentication', 'အထောက်အထား အတည်ပြုခြင်း', 'Proving who you are ("သင်ဘယ်သူလဲ").', '06, 07'],
      ['Authorization', 'ခွင့်ပြုချက် စစ်ဆေးခြင်း', 'Deciding what you may do ("သင်ဘာလုပ်ခွင့်ရှိလဲ").', '06'],
      ['Role-Based Access Control (RBAC)', 'role အလိုက် ခွင့်ပြုချက် ထိန်းချုပ်ခြင်း', 'Permissions attached to roles such as admin or user.', '06'],
      ['IDOR', 'object ID ကို တိုက်ရိုက်ခေါ်သုံး၍ ခွင့်မပြုထားသော ဒေတာ ရယူခြင်း', 'Changing an ID in a request to read someone else’s record because the server never checks ownership.', '06'],
      ['Session', 'အသုံးပြုသူ ချိတ်ဆက်မှု အခြေအနေ', 'Server-side state that remembers a logged-in user between requests.', '06'],
      ['Token', 'ခွင့်ပြုချက် ကိုယ်စားပြု စာသား', 'A value the client sends to prove it holds a session.', '06'],
      ['Ownership check', 'ပိုင်ဆိုင်မှု စစ်ဆေးခြင်း', 'Verifying the requested record belongs to the authenticated user.', '06'],
    ],
  },
  {
    title: 'SQL and databases',
    terms: [
      ['SQL', 'SQL ဘာသာစကား', 'The language used to read and write relational data.', '01'],
      ['Query', 'မေးမြန်းချက်', 'A SQL statement sent to the database.', '01'],
      ['SQL Injection (SQLi)', 'SQL ထည့်သွင်းတိုက်ခိုက်မှု', 'User input changing the structure of a SQL statement.', '01'],
      ['String-built query', 'စာသားပေါင်းစပ်၍ ဖန်တီးသော query', 'SQL assembled with + or template literals, mixing code and data.', '01'],
      ['Prepared statement', 'ကြိုတင်ပြင်ဆင်ထားသော SQL statement', 'A statement parsed first, with data supplied separately afterwards.', '01'],
      ['Parameterized query', 'parameter သုံးထားသော query', 'SQL containing ? placeholders plus a separate values array.', '01'],
      ['Placeholder', 'ကွက်လပ်', 'The ? in a parameterized query.', '01'],
      ['Binding', 'တန်ဖိုး ချိတ်ဆွဲခြင်း', 'Assigning values to placeholders safely.', '01'],
      ['mysql2', 'MySQL ချိတ်ဆက်ရေး library', 'The Node.js driver used to talk to MySQL.', 'Server'],
      ['Connection pool', 'ချိတ်ဆက်မှု အစု', 'Reusable database connections managed by the driver.', 'Server'],
      ['multipleStatements', 'statement အများအပြား ခွင့်ပြုချက်', 'A mysql2 option; kept false so ; DROP … cannot be chained.', 'Server'],
    ],
  },
  {
    title: 'Input handling',
    terms: [
      ['Input validation', 'ထည့်သွင်းဒေတာ စစ်ဆေးခြင်း', 'Rejecting data that is the wrong type, length, or format.', '02'],
      ['Sanitization', 'အန္တရာယ်ရှိ အကြောင်းအရာ ဖယ်ရှားခြင်း', 'Removing or neutralising dangerous parts of data.', '02, 04'],
      ['Escaping', 'အထူးစာလုံးများကို ပုံမှန်စာသားအဖြစ် ပြောင်းခြင်း', 'Making < display as text instead of starting HTML.', '04'],
      ['Allow-list', 'ခွင့်ပြုစာရင်း', 'Only named values are accepted; everything else is rejected.', '02, 03'],
      ['Deny-list', 'ပိတ်ပင်စာရင်း', 'Named values are rejected; everything else is allowed (weaker).', '02, 03'],
    ],
  },
  {
    title: 'Web, CORS, and XSS',
    terms: [
      ['Origin', 'မူလအစ', 'Scheme + host + port, e.g. http://localhost:3000.', 'CORS'],
      ['Same-origin policy', 'တူညီသော origin မူဝါဒ', 'Browsers stop one origin from freely reading another origin’s responses.', 'CORS'],
      ['CORS', 'origin များကြား အရင်းအမြစ် မျှဝေခွင့်', 'Headers by which a server tells the browser which origins may read its responses.', 'CORS'],
      ['Preflight request', 'ကြိုတင်စစ်ဆေးမေးမြန်းမှု', 'An automatic OPTIONS request before certain cross-origin calls.', 'CORS'],
      ['Credentials', 'အထောက်အထား (cookie စသည်)', 'Cookies included in a cross-origin request; requires an exact origin, never *.', 'CORS'],
      ['Content Security Policy (CSP)', 'အကြောင်းအရာ လုံခြုံရေး မူဝါဒ', 'Headers that restrict which scripts and styles a page may load or run.', '04'],
      ['Cross-Site Scripting (XSS)', 'ဆိုက်ဖြတ်ကျော် script ထည့်သွင်းတိုက်ခိုက်မှု', 'Untrusted input reaches the browser as executable HTML or JavaScript.', '04'],
      ['Reflected XSS', 'ပြန်ကြားချက်တွင် ပါလာသော XSS', 'The payload comes back in the same response to the victim.', '04'],
      ['Stored XSS', 'သိုလှောင်ထားသော XSS', 'The payload is saved and served to every visitor later.', '04'],
      ['DOM-based XSS', 'DOM အတွင်း ဖြစ်ပေါ်သော XSS', 'Client-side JavaScript writes untrusted data into the DOM.', '04'],
    ],
  },
  {
    title: 'Files',
    terms: [
      ['File upload', 'ဖိုင်တင်ခြင်း', 'Sending a file from browser to server.', '03'],
      ['Extension', 'ဖိုင်နောက်ဆက်', 'The letters after the last dot, e.g. .png.', '03'],
      ['MIME type', 'ဖိုင်အမျိုးအစား အမှတ်အသား', 'A label such as image/png, supplied by the client and easily faked.', '03'],
      ['Magic bytes', 'ဖိုင်၏ ပထမဆုံး byte အမှတ်အသား', 'The real file signature at the start of the bytes, e.g. 89 50 4E 47 for PNG.', '03'],
      ['Path traversal', 'လမ်းကြောင်း ဖြတ်ကျော်ခြင်း', 'Using ../ in a filename to escape the intended folder.', '03'],
      ['Attachment download', 'ဖိုင်အဖြစ် ဒေါင်းလုဒ်ပေးခြင်း', 'Serving a file so the browser saves it instead of rendering it.', '03'],
    ],
  },
  {
    title: 'Memory and buffers',
    terms: [
      ['Buffer', 'မှတ်ဉာဏ် သိုလှောင်နေရာ', 'A fixed-size region of memory holding bytes.', '05'],
      ['Stack', 'stack မှတ်ဉာဏ်နေရာ', 'Fast, automatically managed memory for local variables and return addresses.', '05'],
      ['Heap', 'heap မှတ်ဉာဏ်နေရာ', 'Manually managed memory for data with a dynamic lifetime.', '05'],
      ['Buffer overflow', 'buffer ပြည့်လျှံ ရေးသွင်းမှု', 'Writing more bytes than the buffer can hold, corrupting neighbours.', '05'],
      ['Bounds check', 'နယ်ပယ်စည်းကမ်း စစ်ဆေးခြင်း', 'Verifying an index or length stays inside the allocation.', '05'],
      ['Stack canary', 'stack ကာကွယ်ရေး အမှတ်အသား', 'A known value placed near the return address to detect overwrites.', '05'],
      ['ASLR', 'မှတ်ဉာဏ်လိပ်စာ ကျပန်းရွှေ့ခြင်း', 'Randomising memory addresses so fixed targets are hard to hit.', '05'],
      ['Memory-safe language', 'မှတ်ဉာဏ် လုံခြုံသော ဘာသာစကား', 'A language whose runtime prevents out-of-bounds access, such as JavaScript.', '05'],
    ],
  },
  {
    title: 'Cryptography',
    terms: [
      ['Encryption', 'ကုဒ်ဝှက်ခြင်း', 'Reversible transformation that hides data with a key.', '07'],
      ['Decryption', 'ကုဒ်ဖော်ခြင်း', 'Reversing encryption with the correct key.', '07'],
      ['Hashing', 'လမ်းတစ်လမ်းသာ hash ပြောင်းခြင်း', 'One-way transformation; the input cannot be recovered from the output.', '07'],
      ['Salt', 'ဆား', 'Random data added before hashing so identical passwords produce different hashes.', '07'],
      ['Plaintext', 'ကုဒ်မဝှက်ထားသော စာသား', 'Readable data, e.g. a password stored as-is.', '07'],
      ['Ciphertext', 'ကုဒ်ဝှက်ထားသော စာသား', 'Unreadable output of encryption.', '07'],
      ['AES-256-GCM', 'AES-256-GCM ကုဒ်ဝှက်စနစ်', 'Authenticated encryption: hides data and detects tampering.', '07'],
      ['IV (initialisation vector)', 'ကုဒ်ဝှက်စတင်တန်ဖိုး', 'Random per-message value; must never repeat for the same key.', '07'],
      ['Auth tag', 'စစ်မှန်ကြောင်း အမှတ်အသား', 'GCM value that fails if the ciphertext was modified.', '07'],
      ['bcrypt', 'bcrypt hash စနစ်', 'Deliberately slow password hashing algorithm with a built-in salt.', '07'],
      ['TLS', 'လုံခြုံသော ချိတ်ဆက်မှု စာဝှက်စနစ်', 'Encrypts traffic between client and server.', '07'],
      ['HTTPS', 'TLS ဖြင့် ကာကွယ်ထားသော HTTP', 'HTTP carried inside TLS; protects data in transit.', '07'],
    ],
  },
];

export default function GlossaryPage() {
  return (
    <div className="page">
      <header className="learn-hero">
        <p className="eyebrow">Learn · vocabulary</p>
        <h1>Glossary</h1>
        <p>
          English is the canonical vocabulary used in code, logs, and the API. The Burmese column is
          a short gloss to connect a term to its meaning — it is not a full translation, and code and
          database names always stay in English.
        </p>
        <p className="hero-note">
          မြန်မာစာသားများသည် အင်္ဂလိပ်စကားလုံးများကို နားလည်ရန် အကူအညီသာဖြစ်သည်။
        </p>
      </header>

      {SECTIONS.map((section, index) => (
        <section className="panel" key={section.title}>
          <div className="section-head">
            <span className="section-num" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <h2>{section.title}</h2>
          </div>
          <div className="table-wrap glossary-wrap">
            <table className="data-table glossary-table">
              <thead>
                <tr>
                  <th>English</th>
                  <th>မြန်မာ</th>
                  <th>Meaning</th>
                  <th>Where</th>
                </tr>
              </thead>
              <tbody>
                {section.terms.map(([term, burmese, meaning, where]) => (
                  <tr key={term}>
                    <td><strong>{term}</strong></td>
                    <td className="glossary-my" lang="my">{burmese}</td>
                    <td>{meaning}</td>
                    <td>{where}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <section className="panel">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">✓</span>
          <h2>How to use these words</h2>
        </div>
        <div className="prose">
          <p>
            Prefer the precise term in your notes: say <em>parameterized query</em> rather than
            &quot;safe SQL&quot;, and <em>authorization</em> rather than &quot;permissions&quot;. When
            you explain a bug to another developer, name the root cause, the input that reaches it,
            and the control that removes it.
          </p>
          <p className="fine-print">
            If a Burmese gloss is unclear or you prefer different wording, tell me and I will update
            both this page and <code>docs/glossary.md</code> together.
          </p>
        </div>
      </section>

      <nav className="lab-pager" aria-label="Lesson navigation">
        <Link href="/learn/mysql" className="pager-link">
          <span>← Previous</span>
          <strong>MySQL and prepared statements</strong>
        </Link>
        <Link href="/" className="pager-link pager-next">
          <span>Back to →</span>
          <strong>Dashboard</strong>
        </Link>
      </nav>
    </div>
  );
}
