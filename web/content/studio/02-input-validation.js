/**
 * Interactive studio content for Lab 02 — Lack of Input Validation.
 */
const LONG_BIO = 'This biography is deliberately long. '.repeat(20);

export const inputValidationStudio = {
  slug: 'input-validation',
  version: 1,

  learn: {
    intro:
      'Validation is a decision about what the server will accept. This lesson separates UX help from a security control, then shows the same invalid data reaching MySQL.',
    steps: [
      {
        id: 'trust-boundary',
        title: 'The browser is a suggestion, not a control',
        my: 'ဘရောက်ဇာသည် အကြံပြုချက်သာဖြစ်ပြီး ထိန်းချုပ်မှု မဟုတ်ပါ။',
        body: [
          'HTML attributes such as required, maxlength, and type="email" help honest users. They do not stop a request built with fetch, curl, or DevTools.',
          'The server receives a JSON body. If the handler stores it without checking, the browser’s rules are irrelevant. The trust boundary is the API, not the form.',
          'Validation belongs on the server, next to the code that persists or acts on the data.',
        ],
        terms: [
          {
            term: 'Trust boundary',
            my: 'ယုံကြည်မှု နယ်နိမိတ်',
            text: 'The point where data moves from a less trusted place to a more trusted one. Browser to API is a trust boundary.',
          },
          {
            term: 'Allow-list',
            my: 'ခွင့်ပြုစာရင်း',
            text: 'Accept only known-good formats, lengths, and fields; reject everything else.',
          },
        ],
        diagram: {
          type: 'flow',
          caption: 'Client checks are usability; server checks are security',
          items: [
            { label: 'Form', detail: 'required, type, maxlength' },
            { label: 'Network', detail: 'fetch or curl can send anything' },
            { label: 'Express', detail: 'must validate every field' },
            { label: 'MySQL', detail: 'stores only accepted values' },
          ],
        },
        code: {
          label: 'Client-side help (not a security control)',
          language: 'html',
          tone: 'neutral',
          source:
            '<input name="email" type="email" required maxlength="190">\n\n<!-- The request below bypasses all three attributes. -->\nPOST /api/labs/02-input-validation/secure/register\n{ "email": "not-an-email", "age": "abc" }',
        },
      },
      {
        id: 'types-lengths',
        title: 'Check type, length, format, and shape',
        my: 'အမျိုးအစား၊ အရှည်၊ ပုံစံနှင့် ဖွဲ့စည်းမှုကို စစ်ပါ။',
        body: [
          'A useful registration check answers four questions: Is the value the right type? Is it within a sensible length? Does it match the expected format? Are there unknown fields?',
          'For this lab: fullName is text (2–80), email must look like an address (≤190), age is a whole number (13–120), and bio is optional (≤500). Unknown fields are rejected.',
          'Normalize before comparing: trim whitespace and lowercase the email. Normalization is not validation by itself, but it prevents “ Alice@Example.com ” from becoming a second identity.',
        ],
        terms: [
          {
            term: 'Normalization',
            my: 'ပုံမှန်ဖြစ်အောင် ပြုလုပ်ခြင်း',
            text: 'A deterministic cleanup such as trim or lowercase, applied before validating or storing.',
          },
          {
            term: 'Unknown field',
            my: 'မသိသော အကွက်',
            text: 'A JSON key the endpoint did not expect. Rejecting it prevents mass-assignment surprises.',
          },
        ],
        diagram: {
          type: 'query',
          caption: 'The allow-list used by the secure validator',
          parts: [
            { text: 'fullName', tone: 'accent' },
            { text: ' 2–80 chars, no control characters', tone: 'plain' },
            { text: '  •  email', tone: 'accent' },
            { text: ' trimmed, lowercased, format, ≤190', tone: 'plain' },
            { text: '  •  age', tone: 'accent' },
            { text: ' whole number 13–120', tone: 'plain' },
            { text: '  •  bio', tone: 'accent' },
            { text: ' optional, ≤500', tone: 'plain' },
          ],
        },
        code: {
          label: 'server/src/routes/labs/02-input-validation/validation.js — secure checks',
          language: 'js',
          tone: 'ok',
          source:
            "const email = asText(body.email).trim().toLowerCase();\nif (!EMAIL_PATTERN.test(email)) {\n  fields.email = 'Enter an email such as learner@example.com.';\n}\n\nif (!/^\\d{1,3}$/.test(ageText) || age < 13 || age > 120) {\n  fields.age = 'Age must be a whole number from 13 to 120.';\n}",
        },
      },
      {
        id: 'why-it-matters',
        title: 'Invalid data becomes tomorrow’s bug',
        my: 'မမှန်ကန်သော ဒေတာသည် နောက်နေ့၏ bug ဖြစ်လာသည်။',
        body: [
          'The immediate INSERT may succeed. The damage appears later: reports divide by a non-numeric age, emails never deliver, exports break, or a downstream service trusts the stored value.',
          'Validation also limits the size of an attack surface. A 600-character bio is not just untidy; it may overflow a downstream field or a log line.',
          'Column types are a last resort, not a validation strategy. They fail after the request has already reached the database, and they often produce a 500 instead of a clear 400.',
        ],
        terms: [
          {
            term: 'Fail closed',
            my: 'မလုပ်ဆောင်ဘဲ ရပ်တန့်ခြင်း',
            text: 'When a check cannot be completed, reject the request rather than storing uncertain data.',
          },
          {
            term: '400 vs 500',
            my: 'အမှား အမျိုးအစား',
            text: '400 means the client sent invalid data; 500 means the server failed unexpectedly. Validation should produce a clear 400.',
          },
        ],
        diagram: {
          type: 'flow',
          caption: 'The same bad age at three layers',
          items: [
            { label: 'Browser', detail: 'type="number" helps the honest path' },
            { label: 'API', detail: 'rejects "abc" with 400 and a field message' },
            { label: 'MySQL', detail: 'stores a clean value; reports keep working' },
            { label: 'Later', detail: 'no surprise divide-by-zero or broken email' },
          ],
        },
        code: {
          label: 'What the secure endpoint returns',
          language: 'json',
          tone: 'ok',
          source:
            '{\n  "ok": false,\n  "error": {\n    "code": "VALIDATION_FAILED",\n    "message": "One or more fields did not pass server-side validation.",\n    "details": {\n      "fields": {\n        "age": "Age must be a whole number from 13 to 120."\n      }\n    }\n  }\n}',
        },
      },
    ],
  },

  practice: {
    intro:
      'Send invalid data to both modes. Vulnerable mode confirms it stored the value; secure mode rejects it before the INSERT. Watch the status code and the teaching fields.',
    exercises: [
      {
        id: 'bad-age',
        title: 'Store the age “abc”',
        objective:
          'Get vulnerable mode to store a non-numeric age, then confirm secure mode rejects the same body with a field-level 400.',
        myObjective:
          'vulnerable mode တွင် ဂဏန်းမဟုတ်သော အသက်ကို သိမ်းစေပါ။ ထို body ကို secure mode က 400 ဖြင့် ငြင်းပယ်ကြောင်း အတည်ပြုပါ။',
        setup:
          'Use a valid name and email so the only failing field is age. This isolates the lesson.',
        fields: [
          { name: 'fullName', label: 'Full name', type: 'text', defaultValue: 'Example Learner' },
          { name: 'email', label: 'Email', type: 'text', defaultValue: 'learner@example.com' },
          { name: 'age', label: 'Age', type: 'text', defaultValue: 'abc' },
          { name: 'bio', label: 'Bio', type: 'textarea', defaultValue: 'Testing validation.' },
        ],
        presets: [
          {
            label: 'Age “abc”',
            note: 'The classic wrong type. Vulnerable stores it; secure rejects it.',
            values: { fullName: 'Example Learner', email: 'learner@example.com', age: 'abc', bio: 'Testing validation.' },
          },
          {
            label: 'Age 9',
            note: 'A number, but outside the allowed range.',
            values: { fullName: 'Example Learner', email: 'learner@example.com', age: '9', bio: '' },
          },
          {
            label: 'Empty name',
            note: 'Nothing checks required fields in vulnerable mode.',
            values: { fullName: ' ', email: 'learner@example.com', age: '25', bio: '' },
          },
        ],
        endpoint: '/api/labs/02-input-validation/{mode}/register',
        hints: [
          'Start from the valid body and change one field at a time. Isolate the lesson.',
          'Type letters into age. Vulnerable mode coerces them to text and stores them; secure mode checks the format.',
          'Compare the HTTP status and the error details. A stored row is status 200; a rejected request is 400 with fields.age.',
        ],
        judge: {
          vulnerable: {
            all: [
              { path: 'status', op: 'eq', value: 200 },
              { path: 'data.stored.age', op: 'eq', value: 'abc' },
            ],
          },
          secure: {
            all: [
              { path: 'status', op: 'eq', value: 400 },
              { path: 'error.details.fields.age', op: 'truthy' },
            ],
          },
        },
        successMessage: {
          vulnerable:
            'Vulnerable mode stored age “abc”. The response echoes the invalid value, proving nothing checked it.',
          secure:
            'Secure mode returned 400 and a field-level message for age. The INSERT never ran.',
        },
        failMessage: {
          vulnerable:
            'A 200 response alone is not enough; the stored age must be “abc”. If MySQL is offline you will see 503 instead.',
          secure:
            'Secure mode must reject the invalid age with 400 and a fields.age message. Check that you did not accidentally send a valid age.',
        },
      },
      {
        id: 'long-bio',
        title: 'Store an oversized bio',
        objective:
          'Show that length is not validated in vulnerable mode, then confirm secure mode rejects a bio longer than 500 characters.',
        myObjective:
          'vulnerable mode တွင် အရှည်ကန့်သတ်မှု မရှိကြောင်း ပြပါ။ ပြီးလျှင် secure mode က စာလုံး ၅၀၀ ကျော်ကို ငြင်းပယ်ကြောင်း အတည်ပြုပါ။',
        setup:
          'The preset bio is over 500 characters but well within the TEXT column. The database can hold it; that is exactly why the application must decide the limit.',
        fields: [
          { name: 'fullName', label: 'Full name', type: 'text', defaultValue: 'Example Learner' },
          { name: 'email', label: 'Email', type: 'text', defaultValue: 'learner@example.com' },
          { name: 'age', label: 'Age', type: 'text', defaultValue: '25' },
          { name: 'bio', label: 'Bio', type: 'textarea', defaultValue: LONG_BIO },
        ],
        presets: [
          {
            label: 'Oversized bio',
            note: `${LONG_BIO.length} characters. Vulnerable stores it; secure rejects it.`,
            values: { fullName: 'Example Learner', email: 'learner@example.com', age: '25', bio: LONG_BIO },
          },
          {
            label: 'Valid short bio',
            note: 'The control case: both modes should accept this.',
            values: { fullName: 'Example Learner', email: 'learner@example.com', age: '25', bio: 'Short and valid.' },
          },
        ],
        endpoint: '/api/labs/02-input-validation/{mode}/register',
        hints: [
          'Length is a validation rule you choose, not a property MySQL magically enforces at the right layer.',
          'TEXT can hold far more than 500 characters. The app must set the product limit.',
          'In secure mode the response should be 400 with fields.bio, not a database error.',
        ],
        judge: {
          vulnerable: {
            all: [
              { path: 'status', op: 'eq', value: 200 },
              { path: 'data.stored.bio', op: 'lengthGt', value: 500 },
            ],
          },
          secure: {
            all: [
              { path: 'status', op: 'eq', value: 400 },
              { path: 'error.details.fields.bio', op: 'truthy' },
            ],
          },
        },
        successMessage: {
          vulnerable:
            'Vulnerable mode stored the whole oversized bio. Column capacity is not a product rule.',
          secure:
            'Secure mode rejected the bio before the INSERT. The response names the field and the limit.',
        },
        failMessage: {
          vulnerable:
            'The stored bio must be longer than 500 characters. If you edited it down, restore the preset.',
          secure:
            'Secure mode should return 400 with fields.bio. A 503 means the database is offline.',
        },
      },
    ],
  },

  challenge: {
    intro:
      'Decide where validation belongs and what the server should do when a check fails. Hints unlock one at a time.',
    items: [
      {
        id: 'where',
        type: 'choice',
        prompt: 'Where must validation run for it to be a security control?',
        myPrompt: 'လုံခြုံရေး ထိန်းချုပ်မှုအဖြစ် validation ကို ဘယ်နေရာတွင် လုပ်ရမည်နည်း။',
        options: [
          { id: 'a', label: 'In the browser, using required and maxlength.' },
          { id: 'b', label: 'On the server, before the data is stored or trusted.' },
          { id: 'c', label: 'In the database column type only.' },
          { id: 'd', label: 'In a CSS class that hides invalid fields.' },
        ],
        answerId: 'b',
        hints: [
          'Think about a request that never uses your form.',
          'HTML attributes are easy to remove with DevTools.',
          'The component that owns the data must enforce the rule.',
        ],
        explanation:
          'The browser is outside your trust boundary. Server-side validation runs on every request, including fetch and curl. Client checks improve usability but cannot be the control.',
        myExplanation:
          'ဘရောက်ဇာသည် ယုံကြည်မှု နယ်နိမိတ်၏ အပြင်ဘက်တွင်ရှိသည်။ ဆာဗာဘက်မှ validation သာ request တိုင်းကို စစ်ဆေးနိုင်သည်။',
        points: 10,
      },
      {
        id: 'status',
        type: 'choice',
        prompt: 'A secure registration request sends an invalid email. What should the API return?',
        myPrompt: 'မမှန်ကန်သော email ပို့လျှင် secure API က ဘာပြန်သင့်သနည်း။',
        options: [
          { id: 'a', label: '200 with saved: true and a warning field.' },
          { id: 'b', label: '400 with a stable code and a per-field message.' },
          { id: 'c', label: '500 with the MySQL error text.' },
          { id: 'd', label: '302 redirect back to the form.' },
        ],
        answerId: 'b',
        hints: [
          'The client sent data the server cannot accept. Which 4xx status communicates that?',
          'Do not store invalid data and call it a warning.',
          'A field-level message helps the learner fix the request without exposing internals.',
        ],
        explanation:
          '400 VALIDATION_FAILED is the honest result: the request is invalid and nothing was stored. Per-field details are safe and useful. 500 would suggest a server bug, and 200 would hide the rejection.',
        myExplanation:
          '400 VALIDATION_FAILED သည် တောင်းဆိုမှု မမှန်ကန်ကြောင်း ရှင်းလင်းစွာ ပြောသည်။ ဘာမှ မသိမ်းဆည်းရသေးပါ။',
        points: 10,
      },
      {
        id: 'short-column',
        type: 'short',
        prompt: 'Why is a database column limit not a substitute for application validation?',
        myPrompt:
          'database column limit သည် application validation ၏ အစားထိုး မဖြစ်နိုင်သည့် အကြောင်းကို ရှင်းပြပါ။',
        answerKeywords: ['late', 'after', 'insert', 'error', '500', 'limit', 'application', 'product'],
        modelAnswer:
          'A column limit is enforced only after the request reaches the database. It cannot express product rules, it may truncate or fail with a 500, and it does not protect other uses of the value. Application validation rejects the request early with a clear message.',
        hints: [
          'When does the column check happen relative to the INSERT?',
          'What does the user see when a column is too short?',
          'Who decides that a bio should be 500 characters rather than 65,535?',
        ],
        explanation:
          'The database is a storage layer. It can enforce physical limits, but it cannot decide your product policy or produce a helpful 400. Validation belongs before persistence, where the app can explain the rule and avoid partial writes.',
        myExplanation:
          'database သည် သိုလှောင်မှု အလွှာဖြစ်သည်။ ထည့်သွင်းပြီးမှသာ limit ကို စစ်ဆေးနိုင်သဖြင့် ရှင်းလင်းသော အမှားပြန်ချက် မပေးနိုင်ပါ။',
        points: 10,
      },
    ],
  },

  fix: {
    intro:
      'The vulnerable handler treats the request as trusted. The secure handler validates every field, rejects unknown keys, and only then builds the INSERT.',
    diffs: [
      {
        id: 'handler-diff',
        title: 'Store first vs validate first',
        summary:
          'Both handlers use a parameterized INSERT. The difference is the decision made before the INSERT runs.',
        vulnerable: {
          label: '02-input-validation/vulnerable.routes.js',
          language: 'js',
          tone: 'danger',
          highlight: [2, 3, 4, 5],
          source:
            "const values = readUnvalidatedRegistration(req.body);\n\nconst [result] = await pool.execute(\n  'INSERT INTO lab02_registrations (full_name, email, age, bio) VALUES (?, ?, ?, ?)',\n  [values.fullName, values.email, values.age, values.bio]\n);\n\nres.json({ ok: true, data: { saved: true, id: result.insertId } });",
        },
        secure: {
          label: '02-input-validation/secure.routes.js',
          language: 'js',
          tone: 'ok',
          highlight: [2, 3, 4, 5, 6, 7],
          source:
            "const result = validateRegistration(req.body);\n\nif (!result.ok) {\n  throw new HttpError(400, 'VALIDATION_FAILED',\n    'One or more fields did not pass server-side validation.',\n    { fields: result.fields });\n}\n\nconst [insert] = await pool.execute(sql, [...values]);",
        },
        notes: [
          {
            line: 2,
            text: 'The vulnerable reader only coerces values to text. Coercion keeps the driver happy; it is not a rule.',
          },
          {
            line: 3,
            text: 'The secure handler refuses to continue when any field fails. Nothing is written.',
          },
          {
            line: 4,
            text: 'The error carries per-field messages so the client can show a useful form error without guessing.',
          },
          {
            line: 7,
            text: 'Only validated, normalized values reach the INSERT. Unknown fields were rejected earlier.',
          },
        ],
        retestExerciseId: 'bad-age',
        takeaway:
          'Validation is a gate before persistence. If invalid data can reach the INSERT, the gate is missing.',
      },
      {
        id: 'validator-diff',
        title: 'A blocklist is not an allow-list',
        summary:
          'Rejecting a few “bad characters” leaves infinite invalid values. The secure validator defines what is allowed and rejects everything else.',
        vulnerable: {
          label: 'A tempting but weak check',
          language: 'js',
          tone: 'danger',
          highlight: [2, 3, 4],
          source:
            "// Do not do this: it misses most invalid input.\nif (email.includes(';') || email.includes('<')) {\n  throw new Error('bad email');\n}\nawait save(email, age, bio); // ",
        },
        secure: {
          label: '02-input-validation/validation.js',
          language: 'js',
          tone: 'ok',
          highlight: [2, 3, 4, 5, 6, 7],
          source:
            "if (!EMAIL_PATTERN.test(email)) {\n  fields.email = 'Enter an email such as learner@example.com.';\n}\n\nif (!/^\\d{1,3}$/.test(ageText) || age < 13 || age > 120) {\n  fields.age = 'Age must be a whole number from 13 to 120.';\n}",
        },
        notes: [
          {
            line: 2,
            text: 'The vulnerable check names two characters. “not-an-email” contains neither, so it passes.',
          },
          {
            line: 4,
            text: 'The secure check tests the whole value against an expected format, then applies a numeric range.',
          },
          {
            line: 6,
            text: 'Every field has its own rule and message. A failed check names exactly what to fix.',
          },
        ],
        retestExerciseId: 'bad-age',
        takeaway:
          'Describe the valid shape, not a list of forbidden characters. Reject unknown fields and fail closed.',
      },
    ],
  },

  assessment: {
    passPercent: 80,
    intro:
      'Three questions, 30 points. Pass at 24. The practical question asks you to choose the evidence, not just the rule.',
    questions: [
      {
        id: 'root',
        type: 'mcq',
        prompt: 'What is missing in the Lab 02 vulnerable handler?',
        options: [
          { id: 'a', label: 'A prepared statement.' },
          { id: 'b', label: 'Server-side validation before persistence.' },
          { id: 'c', label: 'A CORS header.' },
          { id: 'd', label: 'A password hash.' },
        ],
        answerId: 'b',
        explanation:
          'The INSERT is already parameterized. The bug is that no rule decides what may be stored. Validation is the missing control; hashing belongs to Lab 07.',
        points: 10,
      },
      {
        id: 'practical',
        type: 'practical',
        prompt:
          'Which pair of observations proves the fix works?',
        scenario:
          'You send the same body { fullName: "Example Learner", email: "learner@example.com", age: "abc" } to both modes.',
        options: [
          {
            id: 'a',
            label: 'Vulnerable returns 200 and stores age "abc"; secure returns 400 with fields.age and stores nothing.',
          },
          {
            id: 'b',
            label: 'Both return 200, but secure logs a warning.',
          },
          {
            id: 'c',
            label: 'Vulnerable returns 500; secure returns 200.',
          },
          {
            id: 'd',
            label: 'Both return 400; the browser shows a different message.',
          },
        ],
        answerId: 'a',
        explanation:
          'A valid negative test needs the vulnerable baseline and the secure rejection. A warning that still stores the row is not a control.',
        points: 10,
      },
      {
        id: 'short-rules',
        type: 'short',
        prompt: 'Name three different validation rules used in this lab and the field each protects.',
        answerKeywords: ['name', 'email', 'age', 'bio', 'length', 'format', 'range', 'unknown'],
        modelAnswer:
          'fullName: trimmed length 2–80 with control characters rejected. email: trimmed, lowercased, format and maximum length. age: whole number 13–120. bio: optional, maximum 500 characters. Unknown fields are rejected.',
        explanation:
          'Good validation covers type, length, format, and shape. Naming the field and the rule is the difference between “validate input” and an implementable check.',
        points: 10,
      },
    ],
  },

  instructor: {
    intro:
      'Teach validation as a product decision enforced at the trust boundary. The live 200 vs 400 comparison is more convincing than a list of rules.',
    notes: [
      {
        title: 'Start with a bypassed form',
        body:
          'Show the required and maxlength attributes, then submit an invalid JSON body with curl. The form never appears. This separates UI help from server control in one minute.',
      },
      {
        title: 'One rule at a time',
        body:
          'Change a single field, observe a single error, then fix it. Learners see that validation is a set of explicit decisions, not a magic library.',
      },
      {
        title: 'Tie rules to consequences',
        body:
          'Ask what breaks downstream if age is “abc” or an email is malformed. Validation is easier to remember when each rule has a reason.',
      },
    ],
    scenarios: [
      {
        title: 'Reports that divide by age',
        body:
          'A dashboard groups users by age and divides by a numeric value. One stored “abc” becomes a broken report or a 500 for everyone who opens it.',
      },
      {
        title: 'Mass assignment',
        body:
          'A handler copies every JSON key into a record. An unexpected role: "admin" field becomes a privilege escalation. Rejecting unknown fields is a small change with large impact.',
      },
      {
        title: 'Downstream trust',
        body:
          'An internal service assumes email is valid because “the frontend checks it”. Invalid data propagates through exports, notifications, and partner APIs. The boundary check must happen where data enters.',
      },
    ],
    mistakes: [
      'Trusting required, maxlength, or type="email" as security controls.',
      'Validating only the happy path and forgetting empty, oversized, or wrong-type values.',
      'Sanitizing instead of validating, then storing a mutated value the user did not send.',
      'Returning a generic 500 with a database error instead of a clear 400.',
      'Accepting unknown JSON fields and passing them into an update.',
    ],
    teachBack: [
      'Explain why a hidden input is not validation.',
      'Show one invalid body that vulnerable mode stores and secure mode rejects.',
      'Describe the difference between an allow-list and a blocklist.',
      'Name the four validation dimensions used in this lab: type, length, format, shape.',
    ],
  },
};
