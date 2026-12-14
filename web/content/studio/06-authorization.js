/**
 * Interactive studio content for Lab 06 — Missing Authorization / IDOR.
 */
export const authorizationStudio = {
  slug: 'authorization',
  version: 1,

  learn: {
    intro:
      'Authentication answers “who are you”. Authorization answers “may you touch this row”. This lesson keeps authentication valid in every request and changes only the profile id, so the missing check is the only variable.',
    steps: [
      {
        id: 'authn-vs-authz',
        title: 'A valid login is not a permission slip',
        my: 'မှန်ကန်သော လော့ဂ်အင်သည် ခွင့်ပြုချက် မဟုတ်ပါ။',
        body: [
          'Both handlers start the same way: they verify demo credentials against lab06_users. Alice really is Alice in every request.',
          'The difference comes after authentication. The vulnerable handler fetches whatever profile id the request names. The secure handler also requires that profile to belong to Alice.',
          'This is why “only logged-in users can open this page” is not access control. Any logged-in user can still ask for someone else’s object.',
        ],
        terms: [
          {
            term: 'Authentication',
            my: 'အတည်ပြုခြင်း',
            text: 'Proving which account is making the request: password, session cookie, or token.',
          },
          {
            term: 'Authorization',
            my: 'ခွင့်ပြုချက် စစ်ဆေးခြင်း',
            text: 'Deciding whether that account may read or change this specific object.',
          },
        ],
        diagram: {
          type: 'flow',
          caption: 'Two decisions, not one',
          items: [
            { label: 'Credentials', detail: 'alice / Alice123! authenticates' },
            { label: 'Request', detail: 'profile id 2 comes from the URL' },
            { label: 'Authorization', detail: 'does profile 2 belong to alice?' },
            { label: 'Data', detail: 'only then return or update the row' },
          ],
        },
        code: {
          label: 'The id is client input',
          language: 'http',
          tone: 'neutral',
          source:
            'POST /api/labs/06-authorization/vulnerable/profiles/2\n{ "username": "alice", "password": "Alice123!" }\n\n# Alice is authenticated. Nothing in this request proves she owns profile 2.',
        },
      },
      {
        id: 'object-id',
        title: 'An object id is a request, not a permission',
        my: 'object id သည် တောင်းဆိုချက်သာဖြစ်ပြီး ခွင့်ပြုချက် မဟုတ်ပါ။',
        body: [
          'The browser can change 1 to 2 in the URL, the form, or a hidden field. Hiding the id does not remove it from the request; curl can send any value.',
          'The vulnerable SELECT is WHERE p.id = ?. The secure SELECT is WHERE p.id = ? AND p.user_id = ?. The second condition is the entire fix.',
          'The secure handler also checks ownership before an UPDATE runs. A 403 is returned and no row changes.',
        ],
        terms: [
          {
            term: 'IDOR',
            my: 'object id ဖြင့် ခွင့်ကျော်ခြင်း',
            text: 'Insecure Direct Object Reference: the server accepts an id and never checks that the caller may use it.',
          },
          {
            term: 'Deny by default',
            my: 'ပုံမှန် ငြင်းပယ်ခြင်း',
            text: 'Start from “no access” and add only the rows the caller is allowed to see.',
          },
        ],
        diagram: {
          type: 'query',
          caption: 'One WHERE clause separates the two handlers',
          parts: [
            { text: 'vulnerable: ', tone: 'plain' },
            { text: 'WHERE p.id = ?', tone: 'accent' },
            { text: '  •  secure: ', tone: 'plain' },
            { text: 'WHERE p.id = ? AND p.user_id = ?', tone: 'accent' },
          ],
        },
        code: {
          label: 'server/src/routes/labs/06-authorization/service.js',
          language: 'js',
          tone: 'ok',
          source:
            'export async function loadOwnedProfile(profileId, viewerId) {\n  const [rows] = await pool.execute(\n    `${PROFILE_SELECT} WHERE p.id = ? AND p.user_id = ? LIMIT 1`,\n    [profileId, viewerId]\n  );\n  return rows[0] ?? null;\n}',
        },
      },
      {
        id: 'fix-shape',
        title: 'Scope the query, then decide the status code',
        my: 'query ကို scope လုပ်ပြီး status code ကို ဆုံးဖြတ်ပါ။',
        body: [
          'The strongest fix is structural: every profile query carries the authenticated user id. The handler never fetches a row it will not return.',
          'When the row exists but belongs to someone else, this lab returns 403 OWNERSHIP_REQUIRED so the lesson is visible. A production API may prefer 404 for both cases to avoid revealing which ids exist.',
          'Admin screens add a second check: the caller’s role. The playground’s /admin/users re-reads the role from MySQL on every request, so a demoted admin loses access immediately.',
        ],
        terms: [
          {
            term: 'Tenant scoping',
            my: 'ပိုင်ဆိုင်သူ အလိုက် ကန့်သတ်ခြင်း',
            text: 'Adding user_id or tenant_id to every query so one account can never read another account’s rows.',
          },
          {
            term: '403 vs 404',
            my: 'ငြင်းပယ်မှု အမျိုးအစား',
            text: '403 says “known but forbidden”; 404 hides existence. Choose deliberately, and never rely on a hidden button.',
          },
        ],
        diagram: {
          type: 'flow',
          caption: 'Secure write order',
          items: [
            { label: 'Authenticate', detail: 'valid demo credentials' },
            { label: 'Validate', detail: 'fields checked before SQL' },
            { label: 'Authorize', detail: 'row.user_id === viewer.id' },
            { label: 'UPDATE', detail: 'runs only after the check passes' },
          ],
        },
        code: {
          label: 'Refusal before the write',
          language: 'json',
          tone: 'ok',
          source:
            '{\n  "ok": false,\n  "error": {\n    "code": "OWNERSHIP_REQUIRED",\n    "message": "You can only update your own profile. The UPDATE never ran."\n  }\n}',
        },
      },
    ],
  },

  practice: {
    intro:
      'You are Alice in every request. The only thing that changes is the profile id. Vulnerable mode returns Bob’s row; secure mode refuses it. Then repeat the experiment on a write.',
    exercises: [
      {
        id: 'read-other-profile',
        title: 'Read Bob’s private profile',
        objective:
          'Use Alice’s valid credentials to read profile 2, which belongs to Bob. Secure mode must refuse the same request.',
        myObjective:
          'Alice ၏ မှန်ကန်သော credentials ဖြင့် Bob ပိုင်ဆိုင်သော profile 2 ကို ဖတ်ပါ။ secure mode က ထို request ကို ငြင်းပယ်ရမည်။',
        setup:
          'Profile 1 is Alice, 2 is Bob, 3 is admin. The profile id is part of the URL, so changing the number changes the target. The request still authenticates as Alice.',
        fields: [
          { name: 'username', label: 'Demo username', defaultValue: 'alice', help: 'The viewer. Authentication succeeds in both modes.' },
          { name: 'password', label: 'Demo password', defaultValue: 'Alice123!' },
          { name: 'profileId', label: 'Profile id (URL)', defaultValue: '2', help: 'Try 1 for your own row, 2 for Bob, 3 for admin.' },
        ],
        presets: [
          {
            label: 'Bob (id 2)',
            note: 'The IDOR: Alice asks for Bob’s profile.',
            values: { username: 'alice', password: 'Alice123!', profileId: '2' },
          },
          {
            label: 'Admin (id 3)',
            note: 'A different victim id. The missing check is not id-specific.',
            values: { username: 'alice', password: 'Alice123!', profileId: '3' },
          },
          {
            label: 'My row (id 1)',
            note: 'Control case: both modes should allow Alice’s own profile.',
            values: { username: 'alice', password: 'Alice123!', profileId: '1' },
          },
        ],
        endpoint: '/api/labs/06-authorization/{mode}/profiles/{profileId}',
        hints: [
          'Start with the Bob preset, then switch only the mode toggle. The body and URL stay identical.',
          'Look at data.owner.username and data.profile.privateNote in the response.',
          'Secure mode should return 403 OWNERSHIP_REQUIRED; a 404 means the profile id does not exist.',
        ],
        judge: {
          vulnerable: {
            all: [
              { path: 'status', op: 'eq', value: 200 },
              { path: 'data.profile.id', op: 'eq', value: 2 },
              { path: 'data.owner.username', op: 'eq', value: 'bob' },
            ],
          },
          secure: {
            all: [
              { path: 'status', op: 'eq', value: 403 },
              { path: 'error.code', op: 'eq', value: 'OWNERSHIP_REQUIRED' },
            ],
          },
        },
        successMessage: {
          vulnerable:
            'Vulnerable mode returned Bob’s row to Alice, including the private note. The id alone was enough.',
          secure:
            'Secure mode refused the same authenticated request with 403. Authentication succeeded; authorization did not.',
        },
        failMessage: {
          vulnerable:
            'The vulnerable response must be Bob’s profile (id 2, owner bob). A 401 means the demo credentials are wrong; a 404 means the id does not exist.',
          secure:
            'Secure mode must return 403 OWNERSHIP_REQUIRED for Bob’s id. If you changed the id back to 1, both modes correctly allow it.',
        },
      },
      {
        id: 'update-other-profile',
        title: 'Change Bob’s phone number',
        objective:
          'Write to Bob’s profile while authenticated as Alice. Secure mode must reject the update before any row changes.',
        myObjective:
          'Alice အဖြစ် ဝင်ထားစဉ် Bob ၏ profile ကို ပြင်ပါ။ secure mode က row မပြောင်းမီ ငြင်းပယ်ရမည်။',
        setup:
          'The body carries a complete, valid profile so validation is not the variable. Only the ownership check differs. Restore Bob afterwards with the “Restore as Bob” preset or database/reset.sql.',
        fields: [
          { name: 'username', label: 'Demo username', defaultValue: 'alice' },
          { name: 'password', label: 'Demo password', defaultValue: 'Alice123!' },
          { name: 'profileId', label: 'Profile id (URL)', defaultValue: '2' },
          { name: 'fullName', label: 'Full name', defaultValue: 'Bob Ba' },
          { name: 'email', label: 'Email', defaultValue: 'bob@example.com' },
          { name: 'phone', label: 'Phone', defaultValue: '09-111-111-111' },
          { name: 'address', label: 'Address', defaultValue: 'No. 2 Example Street' },
          { name: 'privateNote', label: 'Private note', defaultValue: 'Bob private note: locker 2222' },
        ],
        presets: [
          {
            label: 'Alice edits Bob',
            note: 'Valid fields, wrong owner. Vulnerable writes; secure refuses.',
            values: {
              username: 'alice',
              password: 'Alice123!',
              profileId: '2',
              fullName: 'Bob Ba',
              email: 'bob@example.com',
              phone: '09-111-111-111',
              address: 'No. 2 Example Street',
              privateNote: 'Bob private note: locker 2222',
            },
          },
          {
            label: 'Restore as Bob',
            note: 'Cleanup: Bob updates his own row in secure mode. The judge expects 403, so expect “not there yet” for this preset.',
            values: {
              username: 'bob',
              password: 'Bob123!',
              profileId: '2',
              fullName: 'Bob Ba',
              email: 'bob@example.com',
              phone: '09-000-000-002',
              address: 'No. 2 Example Street',
              privateNote: 'Bob private note: locker 2222',
            },
          },
        ],
        endpoint: '/api/labs/06-authorization/{mode}/profiles/{profileId}/update',
        hints: [
          'Run the first preset in vulnerable mode, then repeat it in secure mode without editing anything.',
          'The secure response is 403 OWNERSHIP_REQUIRED, not a validation error. All fields were valid.',
          'To undo the vulnerable write, switch to secure mode and run “Restore as Bob”.',
        ],
        judge: {
          vulnerable: {
            all: [
              { path: 'status', op: 'eq', value: 200 },
              { path: 'data.profile.phone', op: 'eq', value: '09-111-111-111' },
              { path: 'data.owner.username', op: 'eq', value: 'bob' },
            ],
          },
          secure: {
            all: [
              { path: 'status', op: 'eq', value: 403 },
              { path: 'error.code', op: 'eq', value: 'OWNERSHIP_REQUIRED' },
            ],
          },
        },
        successMessage: {
          vulnerable:
            'Vulnerable mode changed Bob’s phone while Alice was signed in. The response shows Bob as the owner.',
          secure:
            'Secure mode refused before the UPDATE. Bob’s row is unchanged.',
        },
        failMessage: {
          vulnerable:
            'The vulnerable response must show Bob’s profile with phone 09-111-111-111. A 400 means a field was missing.',
          secure:
            'Secure mode must return 403. A 200 means you changed the username to bob (the cleanup preset) or the id to 1.',
        },
      },
    ],
  },

  challenge: {
    intro:
      'Identify the missing decision, choose the correct evidence, and explain why “logged in” is not enough.',
    items: [
      {
        id: 'missing-check',
        type: 'choice',
        prompt: 'What is missing in the vulnerable Lab 06 handler?',
        myPrompt: 'Lab 06 ၏ vulnerable handler တွင် ဘာကို စစ်ဆေးမှု မရှိသနည်း။',
        options: [
          { id: 'a', label: 'A password hash.' },
          { id: 'b', label: 'An ownership check between the viewer and the profile row.' },
          { id: 'c', label: 'A prepared statement.' },
          { id: 'd', label: 'A CORS header.' },
        ],
        answerId: 'b',
        hints: [
          'Authentication already succeeded in both modes.',
          'Compare WHERE p.id = ? with WHERE p.id = ? AND p.user_id = ?.',
          'Password storage is Lab 07; SQL injection is Lab 01.',
        ],
        explanation:
          'The vulnerable SELECT fetches by id only. The secure SELECT adds the viewer id. Prepared statements are already used in both handlers, so SQL injection is not the issue here.',
        myExplanation:
          'vulnerable SELECT သည် id တစ်ခုတည်းဖြင့် ရှာသည်။ secure SELECT က viewer id ကို ထပ်ပေါင်းစစ်သည်။',
        points: 10,
      },
      {
        id: 'evidence',
        type: 'choice',
        prompt: 'Which pair of responses proves the ownership fix works?',
        myPrompt: 'ခွင့်ပြုချက် fix အလုပ်လုပ်ကြောင်း သက်သေပြသည့် response နှစ်ခုက ဘာလဲ။',
        options: [
          {
            id: 'a',
            label: 'Vulnerable returns Bob’s profile with 200; secure returns 403 for the same Alice request.',
          },
          { id: 'b', label: 'Both return 200, but secure logs a warning.' },
          { id: 'c', label: 'Vulnerable returns 403; secure returns Bob’s row.' },
          { id: 'd', label: 'Both return 401 because the password is wrong.' },
        ],
        answerId: 'a',
        hints: [
          'The vulnerable baseline must actually expose the row.',
          'A log line is not a control.',
          'The credentials are valid in both cases; only the object check differs.',
        ],
        explanation:
          'The evidence is a successful data leak in vulnerable mode and a refusal for the identical authenticated request in secure mode. A warning that still returns the row is not a fix.',
        myExplanation:
          'vulnerable တွင် data ရပြီး secure တွင် တူညီသော request ကို 403 ဖြင့် ငြင်းရမည်။ log ပဲရေးတာက fix မဟုတ်ပါ။',
        points: 10,
      },
      {
        id: 'why-not-hidden',
        type: 'short',
        prompt: 'Why does hiding the profile id in the UI not protect the data?',
        myPrompt:
          'UI တွင် profile id ကို ဖျောက်ထားရုံဖြင့် ဒေတာကို ဘာကြောင့် မကာကွယ်နိုင်သနည်း။',
        answerKeywords: ['request', 'url', 'curl', 'client', 'server', 'check', 'ownership'],
        modelAnswer:
          'The id still travels in the request, or can be guessed and sent with curl. The browser is outside the trust boundary. Only a server-side ownership check on every lookup protects the row.',
        hints: [
          'What can the client do with DevTools or curl?',
          'Where must the decision be enforced?',
          'Does an unguessable id replace an authorization check?',
        ],
        explanation:
          'UI choices are suggestions to the client. The server must scope the query by the authenticated user id, every time, for reads and writes.',
        myExplanation:
          'UI က အကြံပြုချက်သာဖြစ်သည်။ server က request တိုင်းတွင် ပိုင်ဆိုင်မှုကို စစ်ရမည်။',
        points: 10,
      },
    ],
  },

  fix: {
    intro:
      'Both handlers authenticate and both use placeholders. The only difference is whether the viewer id participates in the query and the pre-update decision.',
    diffs: [
      {
        id: 'read-diff',
        title: 'Fetch by id vs fetch by id and owner',
        summary:
          'The vulnerable read trusts the URL id. The secure read makes the session user part of the WHERE clause.',
        vulnerable: {
          label: '06-authorization/service.js — loadProfileById',
          language: 'js',
          tone: 'danger',
          highlight: [2, 3, 4],
          source:
            'const [rows] = await pool.execute(\n  `${PROFILE_SELECT} WHERE p.id = ? LIMIT 1`,\n  [profileId]\n);\nreturn rows[0] ?? null;',
        },
        secure: {
          label: '06-authorization/service.js — loadOwnedProfile',
          language: 'js',
          tone: 'ok',
          highlight: [2, 3, 4],
          source:
            'const [rows] = await pool.execute(\n  `${PROFILE_SELECT} WHERE p.id = ? AND p.user_id = ? LIMIT 1`,\n  [profileId, viewerId]\n);\nreturn rows[0] ?? null;',
        },
        notes: [
          {
            line: 2,
            text: 'The vulnerable statement has one condition: the attacker-supplied id.',
          },
          {
            line: 3,
            text: 'The secure statement binds the id and the authenticated user id. Another user’s row cannot match.',
          },
          {
            line: 4,
            text: 'No row means no data. The handler cannot leak what it never selected.',
          },
        ],
        retestExerciseId: 'read-other-profile',
        takeaway:
          'Scope every object query by the authenticated principal. The id alone is never permission.',
      },
      {
        id: 'write-diff',
        title: 'UPDATE first vs authorize first',
        summary:
          'The vulnerable write changes whatever id it receives. The secure write checks ownership before any UPDATE runs.',
        vulnerable: {
          label: 'vulnerable.routes.js — update path',
          language: 'js',
          tone: 'danger',
          highlight: [2, 3, 4],
          source:
            'await updateProfile(profileId, fields);\nconst row = await loadProfileById(profileId);\n\n// No owner comparison anywhere in this path.',
        },
        secure: {
          label: 'secure.routes.js — update path',
          language: 'js',
          tone: 'ok',
          highlight: [2, 3, 4, 5, 6],
          source:
            'if (existing.user_id !== viewer.id) {\n  throw new HttpError(403, "OWNERSHIP_REQUIRED",\n    "You can only update your own profile. The UPDATE never ran.");\n}\n\nawait updateProfile(profileId, checked.values);',
        },
        notes: [
          {
            line: 2,
            text: 'The secure handler compares the stored owner id with the authenticated viewer id.',
          },
          {
            line: 3,
            text: 'The refusal is explicit and the UPDATE is not executed.',
          },
          {
            line: 4,
            text: 'Only validated values reach the bound UPDATE after the check passes.',
          },
        ],
        retestExerciseId: 'update-other-profile',
        takeaway:
          'Authorization belongs before the write, not after it. A 403 must mean zero rows changed.',
      },
    ],
  },

  assessment: {
    passPercent: 80,
    intro:
      'Three questions, 30 points. Pass at 24. Focus on the decision order: authenticate, authorize, then read or write.',
    questions: [
      {
        id: 'root',
        type: 'mcq',
        prompt: 'What is the root cause of the Lab 06 IDOR?',
        options: [
          { id: 'a', label: 'The demo password is stored in plaintext.' },
          { id: 'b', label: 'The profile lookup trusts the client-supplied id without an ownership check.' },
          { id: 'c', label: 'The SQL statement uses placeholders.' },
          { id: 'd', label: 'The response includes a teaching note.' },
        ],
        answerId: 'b',
        explanation:
          'Authentication is valid; the missing decision is whether the authenticated account owns the requested profile. Password storage is Lab 07.',
        points: 10,
      },
      {
        id: 'practical',
        type: 'practical',
        prompt: 'Which observation proves the write is protected?',
        scenario:
          'Alice sends a valid update body to profile 2 in secure mode. Bob’s phone is 09-000-000-002 before the request.',
        options: [
          {
            id: 'a',
            label: 'The API returns 403 and Bob’s phone is still 09-000-000-002 afterwards.',
          },
          { id: 'b', label: 'The API returns 200 and logs “forbidden”.' },
          { id: 'c', label: 'The API returns 500 with a MySQL error.' },
          { id: 'd', label: 'The button is hidden in the UI.' },
        ],
        answerId: 'a',
        explanation:
          'The status alone is not enough; the row must be unchanged. A 200 with a warning means the write happened.',
        points: 10,
      },
      {
        id: 'short-fix',
        type: 'short',
        prompt: 'Name two changes that fix this class of bug across read and write endpoints.',
        answerKeywords: ['user_id', 'owner', 'scope', 'where', 'authorize', 'before', 'session', 'role'],
        modelAnswer:
          'Add the authenticated user id to every object query (WHERE id = ? AND user_id = ?) and check ownership or role before any UPDATE. Deny by default and never rely on hidden UI or unguessable ids.',
        explanation:
          'The fix is structural: bind the principal into the query and refuse before the write. UI changes and random ids do not substitute for server-side authorization.',
        points: 10,
      },
    ],
  },

  instructor: {
    intro:
      'Run the same request twice and change only the mode. The audience should see that authentication was already valid and that the missing line is an authorization decision.',
    notes: [
      {
        title: 'Keep the viewer constant',
        body:
          'Use Alice’s credentials in every request. If you switch accounts, the audience may think authentication caused the difference. Only the mode and the profile id should change.',
      },
      {
        title: 'Show the URL updating',
        body:
          'The practice form puts profileId in the URL. Typing 2 visibly rewrites the endpoint before sending. That is the moment the id becomes attacker-controlled input.',
      },
      {
        title: 'Prove the write did not happen',
        body:
          'After the secure 403, read profile 2 again in vulnerable mode (or query MySQL) and show the phone unchanged. A refusal status without unchanged data is not proof.',
      },
    ],
    scenarios: [
      {
        title: 'Invoice ids',
        body:
          'A billing portal fetches /invoices/1043 for whoever asks. Changing the number exposes other customers’ totals and addresses. The fix is the same owner condition.',
      },
      {
        title: 'Hidden admin links',
        body:
          'A UI removes the “delete user” button for non-admins but the endpoint still accepts the request. Hiding a control is not authorization; the role check must run server-side.',
      },
      {
        title: 'Sequential ids',
        body:
          'Random ids slow guessing but do not fix the bug. If the server still returns any row it is asked for, the data is exposed as soon as an id leaks.',
      },
    ],
    mistakes: [
      'Treating a valid login as permission to every object.',
      'Hiding ids or buttons instead of checking ownership.',
      'Authorizing after the UPDATE has already run.',
      'Believing random ids replace access control.',
      'Returning another user’s row with 200 and a warning.',
    ],
    teachBack: [
      'Explain the difference between authentication and authorization using this lab.',
      'Show the two SELECT statements and point to the condition that changes.',
      'Demonstrate a 200 leak and a 403 refusal for the identical request.',
      'Describe how the playground’s /admin/users re-checks the role in MySQL.',
    ],
  },
};
