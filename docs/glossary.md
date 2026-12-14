# Glossary — English terms with Burmese glosses

English is the canonical technical vocabulary used in code, logs, and tests. The Burmese column is a
short explanation to connect the English term to its meaning; it is not a complete translation and it
is not used in code or database names.

မှတ်ချက် — ဤစာရင်းရှိ မြန်မာစာသားများသည် အင်္ဂလိပ်စကားလုံးများကို နားလည်ရန် အကူအညီသာဖြစ်သည်။
ကုဒ်နှင့် database အမည်များတွင် အင်္ဂလိပ်စာသားကိုသာ အသုံးပြုမည်။

---

## General security

| English | Burmese gloss | Meaning |
|---|---|---|
| Vulnerability | အားနည်းချက် | A weakness that can be misused to make a system behave incorrectly or unsafely |
| Exploit | အားနည်းချက်ကို အသုံးချတိုက်ခိုက်မှု | The action or input that takes advantage of a vulnerability |
| Payload | တိုက်ခိုက်ရာတွင် ပို့ဆောင်သော ဒေတာ | The crafted input that carries the attack |
| Threat model | အန္တရာယ် ခန့်မှန်းချက် | A written list of what could go wrong, who could cause it, and what protects against it |
| Attack surface | တိုက်ခိုက်နိုင်သော မျက်နှာပြင် | Every input, endpoint, and file that an attacker can reach |
| Defence in depth | အလွှာဆင့် ကာကွယ်မှု | Several independent protections, so one failure does not sink the system |
| Least privilege | လိုအပ်သလောက်သာ ခွင့်ပြုခြင်း | Give a user or process only the permissions it truly needs |
| Rate limiting | တောင်းဆိုမှု အရေအတွက် ကန့်သတ်ခြင်း | Limiting how many requests a client may make in a time window |

## Authentication and authorization

| English | Burmese gloss | Meaning |
|---|---|---|
| Authentication | အထောက်အထား အတည်ပြုခြင်း | Proving who you are ("သင်ဘယ်သူလဲ") |
| Authorization | ခွင့်ပြုချက် စစ်ဆေးခြင်း | Deciding what you may do ("သင်ဘာလုပ်ခွင့်ရှိလဲ") |
| Role-Based Access Control (RBAC) | role အလိုက် ခွင့်ပြုချက် ထိန်းချုပ်ခြင်း | Permissions attached to roles such as `admin` or `user` |
| IDOR (Insecure Direct Object Reference) | object ID ကို တိုက်ရိုက်ခေါ်သုံး၍ ခွင့်မပြုထားသော ဒေတာ ရယူခြင်း | Changing an ID in a request to read someone else's record because the server never checks ownership |
| Session | အသုံးပြုသူ ချိတ်ဆက်မှု အခြေအနေ | Server-side state that remembers a logged-in user between requests |
| Token | ခွင့်ပြုချက် ကိုယ်စားပြု စာသား | A value the client sends to prove it holds a session |
| Ownership check | ပိုင်ဆိုင်မှု စစ်ဆေးခြင်း | Verifying the requested record belongs to the authenticated user |

## SQL and databases

| English | Burmese gloss | Meaning |
|---|---|---|
| SQL | SQL ဘာသာစကား | The language used to read and write relational data |
| Query | မေးမြန်းချက် | A SQL statement sent to the database |
| SQL Injection (SQLi) | SQL ထည့်သွင်းတိုက်ခိုက်မှု | User input changing the structure of a SQL statement |
| String-built query | စာသားပေါင်းစပ်၍ ဖန်တီးသော query | SQL assembled with `+` or template literals, mixing code and data |
| Prepared statement | ကြိုတင်ပြင်ဆင်ထားသော SQL statement | A statement parsed first, with data supplied separately afterwards |
| Parameterized query | parameter သုံးထားသော query | SQL containing `?` placeholders plus a separate values array |
| Placeholder | ကွက်လပ် | The `?` in a parameterized query |
| Binding | တန်ဖိုး ချိတ်ဆွဲခြင်း | Assigning values to placeholders safely |
| `mysql2` | MySQL ချိတ်ဆက်ရေး library | The Node.js driver used to talk to MySQL |
| Connection pool | ချိတ်ဆက်မှု အစု | Reusable database connections managed by the driver |
| `multipleStatements` | statement အများအပြား ခွင့်ပြုချက် | A mysql2 option; kept **false** so `; DROP …` cannot be chained |

## Input handling

| English | Burmese gloss | Meaning |
|---|---|---|
| Input validation | ထည့်သွင်းဒေတာ စစ်ဆေးခြင်း | Rejecting data that is the wrong type, length, or format |
| Sanitization | အန္တရာယ်ရှိ အကြောင်းအရာ ဖယ်ရှားခြင်း | Removing or neutralising dangerous parts of data |
| Escaping | အထူးစာလုံးများကို ပုံမှန်စာသားအဖြစ် ပြောင်းခြင်း | Making `<` display as text instead of starting HTML |
| Whitelist / allow-list | ခွင့်ပြုစာရင်း | Only named values are accepted; everything else is rejected |
| Blacklist / deny-list | ပိတ်ပင်စာရင်း | Named values are rejected; everything else is allowed (weaker) |

## Web and CORS

| English | Burmese gloss | Meaning |
|---|---|---|
| Origin | မူလအစ | Scheme + host + port, e.g. `http://localhost:3000` |
| Same-origin policy | တူညီသော origin မူဝါဒ | Browsers stop one origin from freely reading another origin's responses |
| CORS | origin များကြား အရင်းအမြစ် မျှဝေခွင့် | Headers by which a server tells the browser which origins may read its responses |
| Preflight request | ကြိုတင်စစ်ဆေးမေးမြန်းမှု | An automatic `OPTIONS` request before certain cross-origin calls |
| `Access-Control-Allow-Origin` | ခွင့်ပြုထားသော origin | The response header naming the allowed caller origin |
| Credentials | အထောက်အထား (cookie စသည်) | Cookies or HTTP auth included in a cross-origin request; requires exact origin, never `*` |
| Content Security Policy (CSP) | အကြောင်းအရာ လုံခြုံရေး မူဝါဒ | Headers that restrict which scripts/styles a page may load or run |

## Files

| English | Burmese gloss | Meaning |
|---|---|---|
| File upload | ဖိုင်တင်ခြင်း | Sending a file from browser to server |
| Extension | ဖိုင်နောက်ဆက် | The letters after the last dot, e.g. `.png` |
| MIME type | ဖိုင်အမျိုးအစား အမှတ်အသား | A label such as `image/png`, supplied by the client and easily faked |
| Magic bytes | ဖိုင်၏ ပထမဆုံး byte အမှတ်အသား | The real file signature at the start of the bytes, e.g. `89 50 4E 47` for PNG |
| Path traversal | လမ်းကြောင်း ဖြတ်ကျော်ခြင်း | Using `../` in a filename to escape the intended folder |
| Attachment download | ဖိုင်အဖြစ် ဒေါင်းလုဒ်ပေးခြင်း | Serving a file so the browser saves it instead of rendering it |

## Memory and buffers

| English | Burmese gloss | Meaning |
|---|---|---|
| Buffer | မှတ်ဉာဏ် သိုလှောင်နေရာ | A fixed-size region of memory holding bytes |
| Stack | stack မှတ်ဉာဏ်နေရာ | Fast, automatically managed memory for local variables and return addresses |
| Heap | heap မှတ်ဉာဏ်နေရာ | Manually managed memory for data with a dynamic lifetime |
| Buffer overflow | buffer ပြည့်လျှံ ရေးသွင်းမှု | Writing more bytes than the buffer can hold, corrupting neighbours |
| Bounds check | နယ်ပယ်စည်းကမ်း စစ်ဆေးခြင်း | Verifying an index or length stays inside the allocation |
| Stack canary | stack ကာကွယ်ရေး အမှတ်အသား | A known value placed near the return address to detect overwrites |
| ASLR | မှတ်ဉာဏ်လိပ်စာ ကျပန်းရွှေ့ခြင်း | Randomising memory addresses so fixed targets are hard to hit |
| Memory-safe language | မှတ်ဉာဏ် လုံခြုံသော ဘာသာစကား | A language whose runtime prevents out-of-bounds memory access (e.g. JavaScript, Java, Rust) |
| Simulation | သရုပ်ဖော်မှု | A model that shows the concept without using real native memory |

## Cryptography

| English | Burmese gloss | Meaning |
|---|---|---|
| Encryption | ကုဒ်ဝှက်ခြင်း | Reversible transformation that hides data with a key |
| Decryption | ကုဒ်ဖော်ခြင်း | Reversing encryption with the correct key |
| Hashing | လမ်းတစ်လမ်းသာ hash ပြောင်းခြင်း | One-way transformation; you cannot recover the input from the output |
| Salt | ဆား | Random data added before hashing so identical passwords produce different hashes |
| Plaintext | ကုဒ်မဝှက်ထားသော စာသား | Readable data, e.g. `Password123!` stored as-is |
| Ciphertext | ကုဒ်ဝှက်ထားသော စာသား | Unreadable output of encryption |
| AES-256-GCM | AES-256-GCM ကုဒ်ဝှက်စနစ် | Authenticated encryption: hides data and detects tampering |
| IV (initialisation vector) | ကုဒ်ဝှက်စတင်တန်ဖိုး | Random per-message value; must never repeat for the same key |
| Auth tag | စစ်မှန်ကြောင်း အမှတ်အသား | GCM value that fails if ciphertext was modified |
| bcrypt | bcrypt hash စနစ် | Deliberately slow password hashing algorithm with built-in salt |
| TLS | လုံခြုံသော ချိတ်ဆက်မှု စာဝှက်စနစ် | Encrypts traffic between client and server |
| HTTPS | TLS ဖြင့် ကာကွယ်ထားသော HTTP | HTTP carried inside TLS; protects data in transit |

---

If a Burmese gloss is unclear or you prefer a different wording, tell me and I will update this file
and the corresponding lesson content together.
