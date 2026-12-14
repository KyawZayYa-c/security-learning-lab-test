/**
 * Frontend teaching content for all seven labs.
 * English is canonical; Burmese lines are short glosses.
 * Hands-on code, panels and quizzes are added in Phases 4–7.
 */
export const LABS = [
  {
    id: '01-sqli',
    number: '01',
    slug: 'sqli',
    title: { en: 'SQL Injection', my: 'SQL ထည့်သွင်းတိုက်ခိုက်မှု' },
    category: 'Injection',
    tone: 'red',
    difficulty: 'Beginner',
    phase: 'Phase 4',
    endpoint: '/api/labs/01-sqli/{mode}/login',
    overview: {
      en: 'SQL Injection happens when user input becomes part of the SQL query itself instead of being treated as data. A crafted username can change the logic of a login check.',
      my: 'SQL Injection ဆိုသည်မှာ အသုံးပြုသူ ထည့်သွင်းသော စာသားကို ဒေတာအဖြစ် မဆက်ဆံဘဲ SQL query ၏ တစ်စိတ်တစ်ပိုင်းအဖြစ် ပေါင်းစပ်မိသောအခါ ဖြစ်ပေါ်သည်။ ပြင်ဆင်ထားသော username တစ်ခုက login စစ်ဆေးမှု၏ အဓိပ္ပာယ်ကို ပြောင်းလဲနိုင်သည်။',
    },
    learn: [
      'How a SQL query is assembled from strings',
      'Why a single quote can end a value early',
      'Parameterized queries versus string concatenation',
    ],
    flow: [
      'Browser sends a username and password',
      'Express builds one SQL string',
      'MySQL parses code and data together',
      'A returned row is treated as a successful login',
    ],
    rootCause:
      'The application concatenates untrusted input into SQL and treats any returned row as a valid login.',
    expected: {
      vulnerable:
        "A username such as ' OR '1'='1' -- turns the password check into a comment and returns a dummy user.",
      secure:
        'The same payload is compared literally as a username. No row matches and the login fails.',
    },
    fixes: [
      "Use parameterized queries: pool.execute('... WHERE username = ? AND password = ?', [username, password])",
      'Never build SQL with template literals or string concatenation',
      'Validate types and keep the database account least-privileged',
      'Keep multipleStatements disabled as defence in depth',
    ],
    safetyNote:
      'Lab 01 keeps dummy passwords in plaintext so SQL injection is the only lesson. Hashing is Lab 07.',
  },
  {
    id: '02-input-validation',
    number: '02',
    slug: 'input-validation',
    title: { en: 'Lack of Input Validation', my: 'ထည့်သွင်းဒေတာ စစ်ဆေးမှု မရှိခြင်း' },
    category: 'Validation',
    tone: 'amber',
    difficulty: 'Beginner',
    phase: 'Phase 4',
    endpoint: '/api/labs/02-input-validation/{mode}/register',
    overview: {
      en: 'The server accepts whatever the browser sends. Empty fields, wrong types, oversized text, and malformed emails reach storage because nothing checks them.',
      my: 'ဘရောက်ဇာက ပို့လိုက်သည့် ဒေတာကို ဆာဗာက စစ်ဆေးမှုမရှိဘဲ လက်ခံသည်။ ကွက်လပ်၊ မှားယွင်းသော အမျိုးအစား၊ အလွန်ရှည်သော စာသားနှင့် ပုံစံမမှန်သော email များ သိုလှောင်ခန်းထဲ ရောက်သွားသည်။',
    },
    learn: [
      'Client-side versus server-side validation',
      'Type, length, and format checks',
      'Why hidden or disabled inputs are not validation',
    ],
    flow: [
      'Browser submits a registration form',
      'The POST body reaches Express',
      'The vulnerable handler stores it unchanged',
      'The secure handler validates every field first',
    ],
    rootCause:
      'Validation is trusted to the browser, or missing entirely, so invalid data is persisted and trusted later.',
    expected: {
      vulnerable:
        'An empty name, age "abc", or a 10,000-character bio is accepted and stored.',
      secure:
        'The same requests return 400 VALIDATION_FAILED with per-field messages.',
    },
    fixes: [
      'Validate on the server, always',
      'Allow-list formats and lengths; reject unknown fields',
      'Normalize values before comparing (trim, lowercase email)',
      'Return clear 400 errors without echoing unsafe input',
      'Keep client checks for usability only, never as the control',
    ],
  },
  {
    id: '03-file-upload',
    number: '03',
    slug: 'file-upload',
    title: { en: 'Unrestricted File Upload', my: 'ဖိုင်တင်ခြင်း ကန့်သတ်မှု မရှိခြင်း' },
    category: 'File Handling',
    tone: 'green',
    difficulty: 'Intermediate',
    phase: 'Phase 5',
    endpoint: '/api/labs/03-file-upload/{mode}/upload',
    overview: {
      en: 'Checking only the filename extension lets an attacker upload a file whose real content does not match its name. Secure uploads verify size, extension, MIME type, and magic bytes, then rename the file and store it outside the public web root.',
      my: 'ဖိုင်အမည်၏ နောက်ဆက်ကိုသာ စစ်ဆေးလျှင် အမည်နှင့် အမှန်တကယ် အကြောင်းအရာ မကိုက်ညီသော ဖိုင်များ လက်ခံမိနိုင်သည်။ လုံခြုံသော နည်းလမ်းက အရွယ်အစား၊ နောက်ဆက်၊ MIME အမျိုးအစားနှင့် magic bytes ကို စစ်ဆေးပြီး ဖိုင်ကို အမည်အသစ်ပေး၍ public directory အပြင်ဘက်တွင် သိမ်းဆည်းသည်။',
    },
    learn: [
      'How multipart uploads work',
      'Why extension and MIME checks alone are weak',
      'Random filenames and non-public storage',
    ],
    flow: [
      'Browser sends a multipart form',
      'multer buffers the file in memory',
      'The handler checks (or fails to check) metadata and bytes',
      'The file is stored and metadata is recorded',
    ],
    rootCause:
      'The upload trusts client-declared metadata and places files where they could be served or executed.',
    expected: {
      vulnerable:
        'An .html file declared as an image is accepted and its metadata is stored.',
      secure:
        'It is rejected: the extension is not allowed and the magic bytes do not match. Safe files receive a random name.',
    },
    fixes: [
      'Allow-list extensions and verify magic bytes',
      'Enforce a small size limit inside multer',
      'Generate random stored names; never reuse the original path',
      'Store files outside public/static directories',
      'Serve downloads as attachments with X-Content-Type-Options: nosniff',
    ],
    safetyNote: 'Uploaded files are never executed in this lab.',
  },
  {
    id: '04-xss',
    number: '04',
    slug: 'xss',
    title: { en: 'Cross-Site Scripting (XSS)', my: 'ဝဘ်စာမျက်နှာများကြား script ထည့်သွင်းတိုက်ခိုက်မှု' },
    category: 'Client-Side',
    tone: 'purple',
    difficulty: 'Beginner',
    phase: 'Phase 5',
    endpoint: '/api/labs/04-xss/{mode}/comments',
    overview: {
      en: 'XSS happens when untrusted text is placed into the page as HTML. The browser cannot tell your comment from your application’s own script, so a harmless alert() proves the injection.',
      my: 'ယုံကြည်မှုမရှိသော စာသားကို HTML အဖြစ် စာမျက်နှာထဲ ထည့်လိုက်သောအခါ XSS ဖြစ်ပေါ်သည်။ ဘရောက်ဇာသည် သင့်မှတ်ချက်နှင့် သင့် application ၏ script ကို ခွဲခြားမသိနိုင်သဖြင့် ရိုးရှင်းသော alert() ပင် ထိုးဖောက်မှုဖြစ်နိုင်ကြောင်း ပြသနိုင်သည်။',
    },
    learn: [
      'Reflected, stored, and DOM-based XSS',
      'Escaping versus sanitization versus validation',
      'React’s safe text rendering and the one raw-HTML sink',
    ],
    flow: [
      'The comment is stored in MySQL',
      'The page fetches comments',
      'Vulnerable mode injects raw HTML',
      'The browser executes the payload',
    ],
    rootCause:
      'User text is rendered as HTML (dangerouslySetInnerHTML) without sanitization, so markup becomes executable.',
    expected: {
      vulnerable:
        "A comment containing <img src=x onerror=\"alert('XSS')\"> runs alert('XSS').",
      secure:
        'React renders the payload as literal text; no script runs. CSP adds a second layer.',
    },
    fixes: [
      'Render untrusted text with React text nodes; never use dangerouslySetInnerHTML',
      'If HTML is required, sanitize with a maintained allow-list library',
      'Add a restrictive CSP (nonces, no unsafe-inline)',
      'Treat input validation as defence in depth, not the primary fix',
    ],
    safetyNote: 'Payloads in this lab are limited to a harmless alert() in your own browser.',
  },
  {
    id: '05-buffer-overflow',
    number: '05',
    slug: 'buffer-overflow',
    title: { en: 'Buffer Overflow', my: 'buffer ပြည့်လျှံ ရေးသွင်းမှု' },
    category: 'Memory Safety',
    tone: 'blue',
    difficulty: 'Intermediate',
    phase: 'Phase 7',
    endpoint: 'POST /api/labs/05-buffer-overflow/simulate',
    overview: {
      en: 'A buffer is a fixed-size memory region. Writing more bytes than it can hold overwrites neighbouring data. JavaScript cannot demonstrate a real native overflow, so this lab uses a clearly labelled simulation and an optional C file.',
      my: 'Buffer ဆိုသည်မှာ အရွယ်အစား သတ်မှတ်ထားသော မှတ်ဉာဏ်နေရာဖြစ်သည်။ ထိုနေရာထက် ပိုရေးသွင်းလျှင် ဘေးပတ်ဝန်းကျင် ဒေတာများ ပျက်စီးသွားသည်။ JavaScript သည် တကယ့် native မှတ်ဉာဏ် overflow ကို မပြသနိုင်သဖြင့် ဤ lab တွင် ရှင်းလင်းစွာ မှတ်သားထားသော သရုပ်ဖော်မှုနှင့် ရွေးချယ်နိုင်သော C ဖိုင်ကို အသုံးပြုသည်။',
    },
    learn: [
      'Stack versus heap memory',
      'Bounds checks and safe copy limits',
      'Canaries, ASLR, and memory-safe languages',
    ],
    flow: [
      'An input length arrives',
      'It is copied into a fixed-size buffer',
      'Bytes past the end overwrite neighbours',
      'A bounds-checked copy stops at the limit',
    ],
    rootCause:
      'A copy loop or C string function writes based on the input length without checking the destination capacity.',
    expected: {
      vulnerable:
        'A simulated 16-byte write into an 8-byte buffer corrupts the simulated neighbouring field.',
      secure:
        'The bounds check truncates or rejects the input; the neighbouring field stays intact.',
    },
    fixes: [
      'Check lengths before every copy',
      'Use APIs with explicit destination limits, or a memory-safe language',
      'Enable compiler protections (stack canaries, ASLR) as mitigation, not a fix',
      'Test boundary lengths: 0, capacity − 1, capacity, capacity + 1',
    ],
    safetyNote:
      'No shellcode, exploit payloads, or real native execution. The interactive part is a simulation.',
  },
  {
    id: '06-authorization',
    number: '06',
    slug: 'authorization',
    title: { en: 'Missing Authorization / IDOR', my: 'ခွင့်ပြုချက် စစ်ဆေးမှု မရှိခြင်း (IDOR)' },
    category: 'Access Control',
    tone: 'rose',
    difficulty: 'Beginner',
    phase: 'Phase 6',
    endpoint: '/api/labs/06-authorization/{mode}/profiles/:id',
    overview: {
      en: 'Authentication proves who you are; authorization decides what you may read. If the server looks up /profiles/2 without checking that profile 2 belongs to the logged-in user, changing the id is enough.',
      my: 'Authentication က သင်ဘယ်သူလဲကို အတည်ပြုသည်။ Authorization က သင် ဘာကို ဖတ်ခွင့်ရှိသည်ကို ဆုံးဖြတ်သည်။ လော့ဂ်အင်ဝင်ထားသူနှင့် profile 2 ပိုင်ဆိုင်မှုကို မစစ်ဆေးဘဲ /profiles/2 ကို ဖတ်လျှင် id ပြောင်းရုံဖြင့် တခြားသူ၏ ဒေတာကို ရနိုင်သည်။',
    },
    learn: [
      'Authentication versus authorization',
      'Role-based access control and ownership checks',
      'Why hiding a button is not access control',
    ],
    flow: [
      'The request names a demo account and a profile id',
      'The API authenticates that account',
      'The vulnerable server returns the row without an ownership check',
      'The secure server compares the record owner with the authenticated user',
    ],
    rootCause:
      'The API trusts the object id supplied by the client and never verifies ownership or role on the server.',
    expected: {
      vulnerable:
        "Alice's demo account can read Bob's profile and private note by requesting profile id 2.",
      secure:
        'The same request returns 403 OWNERSHIP_REQUIRED. A missing id returns 404 instead.',
    },
    fixes: [
      'Check ownership on every object lookup',
      'Check roles server-side for admin actions',
      'Deny by default and scope queries by user_id',
      'Do not rely on hidden UI or unguessable ids',
    ],
  },
  {
    id: '07-encryption',
    number: '07',
    slug: 'encryption',
    title: { en: 'Unencrypted Data', my: 'ကုဒ်မဝှက်ထားသော ဒေတာ' },
    category: 'Cryptography',
    tone: 'teal',
    difficulty: 'Intermediate',
    phase: 'Phase 6',
    endpoint: '/api/labs/07-encryption/{mode}/accounts',
    overview: {
      en: 'Plaintext passwords and unencrypted secrets are readable by anyone who sees the database, a backup, or a log. Passwords need slow one-way hashing; sensitive data at rest needs authenticated encryption.',
      my: 'ကုဒ်မဝှက်ထားသော စကားဝှက်နှင့် လျှို့ဝှက်ဒေတာများကို database၊ backup သို့မဟုတ် log ကို မြင်သူတိုင်း ဖတ်နိုင်သည်။ စကားဝှက်များအတွက် နှေးသော one-way hash လိုအပ်ပြီး သိမ်းဆည်းထားသော ဒေတာအတွက် authenticated encryption လိုအပ်သည်။',
    },
    learn: [
      'Encryption versus hashing',
      'bcrypt and per-user salts',
      'AES-256-GCM and tamper detection',
      'TLS for data in transit',
    ],
    flow: [
      'Registration submits a password',
      'Vulnerable mode stores it as text',
      'Secure mode hashes it with bcrypt',
      'A database leak exposes text versus an irreversible hash',
    ],
    rootCause:
      'Sensitive values are stored in a readable or reversible form, and transport security is treated as optional.',
    expected: {
      vulnerable: 'The stored row shows Password123! exactly as typed.',
      secure:
        'The stored row shows a bcrypt hash; the original password cannot be read back.',
    },
    fixes: [
      'Hash passwords with bcrypt or Argon2id and a per-user salt',
      'Encrypt sensitive data at rest with AES-256-GCM',
      'Keep keys outside the database and rotate them',
      'Enforce HTTPS/TLS in real deployments',
      'Never log secrets',
    ],
  },
];

export function getLabBySlug(slug) {
  return LABS.find((lab) => lab.slug === slug) ?? null;
}

export function getAdjacentLabs(slug) {
  const index = LABS.findIndex((lab) => lab.slug === slug);
  if (index === -1) return { previous: null, next: null };
  return {
    previous: index > 0 ? LABS[index - 1] : null,
    next: index < LABS.length - 1 ? LABS[index + 1] : null,
  };
}

export const CATEGORIES = [...new Set(LABS.map((lab) => lab.category))];
