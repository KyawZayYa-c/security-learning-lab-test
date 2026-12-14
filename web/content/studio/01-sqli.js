/**
 * Interactive studio content for Lab 01 — SQL Injection.
 * All prose is data. No HTML is injected anywhere in the UI.
 */
export const sqliStudio = {
  slug: 'sqli',
  version: 1,

  learn: {
    intro:
      'Follow one username from the form to MySQL. Each step adds one idea, so the payload at the end feels inevitable rather than magical.',
    steps: [
      {
        id: 'where-clause',
        title: 'A login form is really a WHERE clause',
        my: 'လော့ဂ်အင်ဖောင်သည် အမှန်တကယ် WHERE clause တစ်ခုဖြစ်သည်။',
        body: [
          'The users table stores one row per account. A login is a question: “is there a row whose username and password both match what I typed?”',
          'SQL expresses that question with a WHERE clause. Read the query from left to right: choose columns, choose the table, then filter rows.',
        ],
        terms: [
          {
            term: 'Query (query)',
            my: 'မေးခွန်း / SQL စာကြောင်း',
            text: 'A complete SQL instruction sent to the database, such as SELECT … FROM … WHERE ….',
          },
          {
            term: 'WHERE clause',
            my: 'ရွေးချယ်မှု အပိုင်း',
            text: 'The filter that decides which rows match. Login checks live here.',
          },
        ],
        diagram: {
          type: 'query',
          caption: 'The intended query, with the two user values in quotes',
          parts: [
            { text: 'SELECT id, username, role ', tone: 'plain' },
            { text: 'FROM lab01_users ', tone: 'plain' },
            { text: 'WHERE username = ', tone: 'accent' },
            { text: "'alice'", tone: 'value' },
            { text: ' AND password = ', tone: 'accent' },
            { text: "'Password123!'", tone: 'value' },
          ],
        },
        code: {
          label: 'The question in plain English',
          language: 'text',
          tone: 'neutral',
          source: 'Find a user row\n  where username equals "alice"\n  and password equals "Password123!".\nReturn at most one row.',
        },
      },
      {
        id: 'string-assembly',
        title: 'Concatenation turns text into syntax',
        my: 'စာသားများကို ပေါင်းစပ်လိုက်သောအခါ syntax အဖြစ် ပြောင်းသွားသည်။',
        body: [
          'The vulnerable handler builds the SQL string with + or a template literal. The quotes around the username are written by the developer, not by MySQL.',
          'So a single quote typed by the user can close the string early. Everything after it is no longer a value; MySQL reads it as SQL code.',
          'The sequence -- (dash dash space) starts a MySQL comment. A payload can use it to remove the password check from the query.',
        ],
        terms: [
          {
            term: 'Concatenation',
            my: 'စာသားပေါင်းစပ်ခြင်း',
            text: 'Joining strings together. Safe for display text, unsafe for SQL syntax.',
          },
          {
            term: 'Comment (-- )',
            my: 'မှတ်ချက်',
            text: 'SQL ignores everything after -- to the end of the line. Attackers use it to delete the rest of a condition.',
          },
        ],
        diagram: {
          type: 'flow',
          caption: 'How the payload travels',
          items: [
            { label: 'Browser', detail: "username = ' OR '1'='1' -- " },
            { label: 'String builder', detail: "inserts the raw text between two quotes" },
            { label: 'MySQL parser', detail: 'sees a quote, OR, a comparison, then a comment' },
            { label: 'Handler', detail: 'any returned row is treated as a successful login' },
          ],
        },
        code: {
          label: 'server/src/routes/labs/01-sqli/service.js — intentionally wrong',
          language: 'js',
          tone: 'danger',
          source:
            "const sql =\n  \"SELECT id, username, role FROM lab01_users \" +\n  \"WHERE username = '\" + username + \"' \" +\n  \"AND password = '\" + password + \"' LIMIT 5\";\n\nconst [rows] = await pool.query(sql); // one assembled string\nconst user = rows[0] ?? null;         // any row = login",
        },
      },
      {
        id: 'injected-query',
        title: 'See the query the database actually received',
        my: 'database သို့ ရောက်သွားသော query အမှန်ကို ကြည့်ပါ။',
        body: [
          'With the payload “\' OR \'1\'=\'1\' -- ”, the first quote closes the username value. OR \'1\'=\'1\' is always true.',
          'Then -- comments out the rest of the line, including the password condition. MySQL returns the first matching row, so the handler believes the login succeeded.',
          'This is why the lab returns the executed SQL. The response is the evidence, not a guess.',
        ],
        terms: [
          {
            term: 'Tautology',
            my: 'အမြဲမှန်သော ဝါကျ',
            text: "A condition that is always true, such as '1'='1'. It makes the WHERE clause match rows the developer never intended.",
          },
          {
            term: 'Payload',
            my: 'တိုက်ခိုက်ရေး စာသား',
            text: 'The input crafted to change application behaviour. Here it is a harmless local test string.',
          },
        ],
        diagram: {
          type: 'query',
          caption: 'The same query after concatenation',
          parts: [
            { text: 'SELECT id, username, role FROM lab01_users WHERE username = ', tone: 'plain' },
            { text: "''", tone: 'danger' },
            { text: ' OR ', tone: 'danger' },
            { text: "'1'='1'", tone: 'danger' },
            { text: ' -- ', tone: 'comment' },
            { text: "' AND password = 'anything'", tone: 'dead' },
          ],
        },
        code: {
          label: 'What the handler sends',
          language: 'sql',
          tone: 'danger',
          source:
            "SELECT id, username, role FROM lab01_users\nWHERE username = '' OR '1'='1' -- ' AND password = 'anything'\nLIMIT 5;",
        },
      },
      {
        id: 'parameter-binding',
        title: 'The fix: keep code and data separate',
        my: 'ပြင်ဆင်နည်း — code နှင့် data ကို သီးခြားထားပါ။',
        body: [
          'A parameterized query sends a fixed template with ? placeholders and a separate array of values. The driver hands both to MySQL.',
          'MySQL parses the template first, then binds each value as data. A quote inside the value can never become syntax.',
          'Escaping quotes by hand is fragile: character sets, numeric contexts, and LIKE clauses all create edge cases. Parameter binding removes the category of bug.',
          'Defence in depth: keep multipleStatements off, use a least-privilege database account, and never show raw SQL errors to real users.',
        ],
        terms: [
          {
            term: 'Parameterized query',
            my: 'ပါရာမီတာ query',
            text: 'A query template with placeholders whose values are bound separately by the driver.',
          },
          {
            term: 'Prepared statement',
            my: 'ကြိုတင်ပြင်ဆင်ထားသော statement',
            text: 'The database-side form of a parameterized query. MySQL parses the template once, then executes it with values.',
          },
        ],
        diagram: {
          type: 'flow',
          caption: 'Binding keeps the payload in the data lane',
          items: [
            { label: 'Template', detail: 'WHERE username = ? AND password = ?' },
            { label: 'Values', detail: "[' OR '1'='1' -- , anything]" },
            { label: 'MySQL', detail: 'parses only the template; values are data' },
            { label: 'Result', detail: 'no row matches — login fails' },
          ],
        },
        code: {
          label: 'server/src/routes/labs/01-sqli/service.js — fixed',
          language: 'js',
          tone: 'ok',
          source:
            "const sql =\n  'SELECT id, username, role FROM lab01_users ' +\n  'WHERE username = ? AND password = ? LIMIT 1';\n\nconst [rows] = await pool.execute(sql, [username, password]);\nconst user = rows[0] ?? null;",
        },
      },
    ],
  },

  practice: {
    intro:
      'Send a real request from this page. The API records the exact SQL it built, so you can compare the vulnerable and secure outcomes with evidence.',
    exercises: [
      {
        id: 'bypass',
        title: 'Bypass the password check',
        objective:
          'Make the vulnerable login succeed without knowing the correct password, then watch the same payload fail in secure mode.',
        myObjective:
          'မှန်ကန်သော စကားဝှက်မသိဘဲ vulnerable login ကို အောင်မြင်စေပါ။ ထို payload ကို secure mode တွင် ပြန်စမ်းပါ။',
        setup:
          'The demo account is alice / Password123!, but you do not need the real password. Change the username and keep any password.',
        fields: [
          {
            name: 'username',
            label: 'Username',
            type: 'text',
            placeholder: "alice' -- ",
            defaultValue: "alice' -- ",
            help: 'This value is inserted between quotes by the vulnerable handler.',
          },
          {
            name: 'password',
            label: 'Password',
            type: 'text',
            placeholder: 'anything',
            defaultValue: 'anything',
            help: 'Any text works if the payload comments out the password check.',
          },
        ],
        presets: [
          {
            label: 'Normal login',
            note: 'A correct username and password. Both modes should succeed.',
            values: { username: 'alice', password: 'Password123!' },
          },
          {
            label: 'Comment out the check',
            note: 'Close the username quote, then comment out the password condition.',
            values: { username: "alice' -- ", password: 'anything' },
          },
          {
            label: 'Always-true condition',
            note: 'Make the WHERE clause true without naming a user.',
            values: { username: "' OR '1'='1' -- ", password: 'anything' },
          },
          {
            label: 'Broken quote',
            note: 'An unmatched quote produces a SQL syntax error in vulnerable mode.',
            values: { username: "'", password: 'anything' },
          },
        ],
        endpoint: '/api/labs/01-sqli/{mode}/login',
        hints: [
          'Start with a real username so the first half of the WHERE clause is true. Then think about how to remove the second half.',
          'A single quote closes the username string. After that, MySQL expects SQL code, not more text. Try OR \'1\'=\'1\'.',
          "Finish with -- (dash dash space). MySQL treats the rest of the line as a comment, so the password condition disappears.",
        ],
        judge: {
          vulnerable: {
            all: [
              { path: 'data.authenticated', op: 'eq', value: true },
              { path: 'teaching.executedQuery', op: 'includes', value: '--' },
            ],
          },
          secure: {
            all: [
              { path: 'data.authenticated', op: 'eq', value: false },
              { path: 'teaching.queryTemplate', op: 'includes', value: '?' },
            ],
          },
        },
        successMessage: {
          vulnerable:
            'You logged in as alice without using her password. The executed SQL shows the comment marker that removed the password check.',
          secure:
            'The same payload was compared literally as a username. No row matched, so the login failed.',
        },
        failMessage: {
          vulnerable:
            'The request ran, but the login did not succeed. Check the executed SQL: did your quote close the string, and did -- comment out the rest?',
          secure:
            'Secure mode is expected to fail this login. If it succeeded, the query is not parameterized.',
        },
      },
      {
        id: 'syntax-error',
        title: 'Break the query and read the error',
        objective:
          'Cause a syntax error in vulnerable mode with an unmatched quote, then confirm that secure mode treats the same quote as plain data.',
        myObjective:
          'မကိုက်ညီသော quote ဖြင့် vulnerable mode တွင် syntax error ဖြစ်စေပါ။ secure mode တွင် ထို quote ကို ဒေတာအဖြစ်သာ ကိုင်တွယ်ကြောင်း အတည်ပြုပါ။',
        setup:
          'A syntax error is useful evidence: it proves the input reached the SQL parser as code. Secure mode should not produce a syntax error.',
        fields: [
          {
            name: 'username',
            label: 'Username',
            type: 'text',
            placeholder: "'",
            defaultValue: "'",
          },
          {
            name: 'password',
            label: 'Password',
            type: 'text',
            placeholder: 'anything',
            defaultValue: 'anything',
          },
        ],
        presets: [
          {
            label: 'One unmatched quote',
            note: 'The assembled query ends with an open string literal.',
            values: { username: "'", password: 'anything' },
          },
          {
            label: 'Stacked statement attempt',
            note: 'multipleStatements is off, so a second statement is rejected.',
            values: { username: "'; SELECT 1; -- ", password: 'anything' },
          },
        ],
        endpoint: '/api/labs/01-sqli/{mode}/login',
        hints: [
          'Think about the quote characters the handler adds around your value. What happens if you add one more?',
          'A single apostrophe is enough to leave the string literal open. MySQL then reaches the end of the query instead of a closing quote.',
          "In secure mode the same apostrophe travels as data. The template still has balanced quotes, so there is no syntax error.",
        ],
        judge: {
          vulnerable: {
            any: [
              { path: 'error.code', op: 'eq', value: 'QUERY_ERROR' },
              { path: 'status', op: 'eq', value: 400 },
            ],
          },
          secure: {
            all: [{ path: 'data.authenticated', op: 'eq', value: false }],
          },
        },
        successMessage: {
          vulnerable:
            'MySQL rejected the assembled query. The error is the proof that your text became SQL syntax.',
          secure:
            'Secure mode returned a normal “no match” response. The quote stayed inside a bound value.',
        },
        failMessage: {
          vulnerable:
            'No syntax error was recorded. If the database is offline you will see DB_UNAVAILABLE instead; start MySQL and retry.',
          secure:
            'The secure request should complete with authenticated: false. A 503 means the database is offline, not that the fix failed.',
        },
      },
    ],
  },

  challenge: {
    intro:
      'No answers are shown until you commit. Ask for a hint one level at a time, then check your reasoning. Wrong answers can be retried.',
    items: [
      {
        id: 'identify-cause',
        type: 'choice',
        prompt: 'Which change would actually stop this SQL injection?',
        myPrompt: 'ဤ SQL injection ကို အမှန်တကယ် ရပ်တန့်နိုင်သော ပြောင်းလဲမှုက ဘယ်ဟာလဲ။',
        options: [
          { id: 'a', label: 'Hide the login form when the password is wrong.' },
          { id: 'b', label: 'Replace the assembled SQL string with pool.execute and ? placeholders.' },
          { id: 'c', label: 'Use a longer, more complicated password.' },
          { id: 'd', label: 'Escape every apostrophe in JavaScript with a backslash.' },
        ],
        answerId: 'b',
        hints: [
          'The vulnerability is about how the query is built, not how the form looks.',
          'A backslash escape is not how MySQL string literals work. The driver has a proper mechanism.',
          'Parameter binding sends the template and the values separately. That is the category-level fix.',
        ],
        explanation:
          'pool.execute with ? placeholders keeps input in the data lane. MySQL parses only the fixed template, so quotes and comment markers cannot change the query structure. Hiding UI or lengthening passwords does not touch the cause, and ad-hoc escaping is fragile.',
        myExplanation:
          'pool.execute နှင့် ? placeholder များက input ကို ဒေတာအဖြစ် သီးခြားထားသည်။ MySQL က ပုံသေ template ကိုသာ parse လုပ်သဖြင့် quote နှင့် comment များ query ဖွဲ့စည်းမှုကို မပြောင်းနိုင်ပါ။',
        points: 10,
      },
      {
        id: 'read-query',
        type: 'choice',
        prompt:
          "The handler ran: SELECT … WHERE username = '' OR '1'='1' -- ' AND password = 'anything'. Why did it return a row?",
        myPrompt:
          'အထက်ပါ query သည် အဘယ်ကြောင့် row ပြန်ပေးသနည်း။',
        options: [
          { id: 'a', label: "Because '1'='1' is always true and the rest of the line is a comment." },
          { id: 'b', label: 'Because the password "anything" is a valid demo password.' },
          { id: 'c', label: 'Because SELECT always returns every row when LIMIT is used.' },
          { id: 'd', label: 'Because MySQL ignores the WHERE clause for short usernames.' },
        ],
        answerId: 'a',
        hints: [
          'Look at what the database parser sees after the first two quotes.',
          'The OR comparison is evaluated as SQL, not as text.',
          'Everything after -- is ignored, including the password check.',
        ],
        explanation:
          "The quote closes the username value. OR '1'='1' is a tautology, so the filter matches. The -- sequence comments out the password condition. A returned row is then treated as a successful login.",
        myExplanation:
          'quote က username တန်ဖိုးကို ပိတ်လိုက်သည်။ \'1\'=\'1\' သည် အမြဲမှန်သဖြင့် filter ကိုက်ညီသည်။ -- နောက်ပိုင်းကို comment အဖြစ် သတ်မှတ်သဖြင့် password စစ်ဆေးမှု ပျောက်သွားသည်။',
        points: 10,
      },
      {
        id: 'explain-comment',
        type: 'short',
        prompt:
          'In your own words, explain why the two characters -- (dash dash space) matter in this payload.',
        myPrompt:
          'ဤ payload တွင် -- (dash dash space) သည် အဘယ်ကြောင့် အရေးကြီးသည်ကို သင့်စကားဖြင့် ရှင်းပြပါ။',
        answerKeywords: ['comment', 'ignore', 'password', 'condition', 'rest'],
        modelAnswer:
          'The -- sequence starts a MySQL comment, so everything after it is ignored. In the assembled query, that removes the AND password = … condition, which lets the login match without the correct password.',
        hints: [
          'What does SQL do with text after a comment marker?',
          'Which part of the original query sits after the payload?',
          'If that part is ignored, which check disappears?',
        ],
        explanation:
          'The comment marker does not guess the password or bypass a check in the application code. It removes the remaining SQL condition from the query that MySQL parses. That is why parameter binding, not input filtering, is the structural fix.',
        myExplanation:
          'comment marker က password ကို ခန့်မှန်းတာ မဟုတ်ပါ။ MySQL parse လုပ်သော query ထဲမှ ကျန်စစ်ဆေးမှုကို ဖယ်ရှားလိုက်ခြင်းဖြစ်သည်။',
        points: 10,
      },
      {
        id: 'defence-depth',
        type: 'choice',
        prompt: 'Which setting is defence in depth rather than the primary fix for SQL injection?',
        myPrompt:
          'SQL injection အတွက် အဓိကပြင်ဆင်ချက် မဟုတ်ဘဲ ထပ်ဆောင်း ကာကွယ်မှုဖြစ်သော setting က ဘယ်ဟာလဲ။',
        options: [
          { id: 'a', label: 'Use placeholders for every user value.' },
          { id: 'b', label: 'Keep multipleStatements disabled on the connection.' },
          { id: 'c', label: 'Treat all input as data, never as SQL structure.' },
          { id: 'd', label: 'Never build a query with string concatenation.' },
        ],
        answerId: 'b',
        hints: [
          'One option limits the damage of a mistake but does not fix how the query is built.',
          'Stacked statements are a separate attack surface from a single injected WHERE clause.',
          'The primary fix must apply to every query, including one that never uses a semicolon.',
        ],
        explanation:
          'multipleStatements:false blocks stacked statements such as ; DROP TABLE …, which is valuable. But a single statement can still be altered by injection. Parameter binding is the primary fix; disabling stacked statements is a second layer.',
        myExplanation:
          'multipleStatements:false သည် ; DROP TABLE ကဲ့သို့ ထပ်ဆောင်း statement များကို ကာကွယ်သည်။ သို့သော် statement တစ်ခုတည်းကိုပင် ပြောင်းလဲနိုင်သဖြင့် parameter binding သာ အဓိကပြင်ဆင်ချက်ဖြစ်သည်။',
        points: 10,
      },
    ],
  },

  fix: {
    intro:
      'Compare the two handlers line by line. The secure version is not a longer filter; it removes the string assembly entirely.',
    diffs: [
      {
        id: 'query-diff',
        title: 'String assembly vs parameter binding',
        summary:
          'The vulnerable version writes user text into the SQL template. The secure version keeps the template fixed and binds values separately.',
        vulnerable: {
          label: 'vulnerable.routes.js + service.js',
          language: 'js',
          tone: 'danger',
          highlight: [2, 3, 4, 5, 6, 7],
          source:
            "const sql =\n  `SELECT id, username, role FROM lab01_users\n   WHERE username = '${username}'\n   AND password = '${password}' LIMIT 5`;\n\nconst [rows] = await pool.query(sql);\nconst user = rows[0] ?? null;",
        },
        secure: {
          label: 'secure.routes.js + service.js',
          language: 'js',
          tone: 'ok',
          highlight: [2, 3, 4, 5, 6],
          source:
            "const sql =\n  'SELECT id, username, role FROM lab01_users ' +\n  'WHERE username = ? AND password = ? LIMIT 1';\n\nconst [rows] = await pool.execute(sql, [username, password]);\nconst user = rows[0] ?? null;",
        },
        notes: [
          {
            line: 2,
            text: 'The vulnerable template is built with interpolation; the secure template is a constant string.',
          },
          {
            line: 4,
            text: 'The vulnerable query puts quotes around the raw value. The secure query uses ? and a separate values array.',
          },
          {
            line: 6,
            text: 'pool.query runs an assembled string. pool.execute prepares the template and binds values. The API difference is the lesson.',
          },
        ],
        retestExerciseId: 'bypass',
        takeaway:
          'Do not try to clean the payload. Change the mechanism so the payload is never parsed as SQL.',
      },
      {
        id: 'pool-diff',
        title: 'Defence in depth on the connection',
        summary:
          'Stacked statements are disabled at the pool level. This is not the primary fix, but it limits a second class of damage.',
        vulnerable: {
          label: 'A pool that allows chaining (do not use)',
          language: 'js',
          tone: 'danger',
          highlight: [4],
          source:
            "export const pool = mysql.createPool({\n  host: env.db.host,\n  user: env.db.user,\n  // Danger: a payload can append: ; DROP TABLE ...\n  multipleStatements: true,\n  database: env.db.name,\n});",
        },
        secure: {
          label: 'server/src/db/pool.js',
          language: 'js',
          tone: 'ok',
          highlight: [4],
          source:
            "export const pool = mysql.createPool({\n  host: env.db.host,\n  user: env.db.user,\n  // One statement per call, even if a payload tries to chain.\n  multipleStatements: false,\n  database: env.db.name,\n});",
        },
        notes: [
          {
            line: 4,
            text: 'One boolean. With multipleStatements true, a single query call can execute several statements separated by semicolons.',
          },
          {
            line: 5,
            text: 'The database account is also least-privileged, so even a successful stacked statement has less to damage.',
          },
        ],
        retestExerciseId: 'syntax-error',
        takeaway:
          'Layer the controls: parameter binding first, then least privilege and driver limits. Never rely on one checkbox.',
      },
    ],
  },

  assessment: {
    passPercent: 80,
    intro:
      'Four questions, 40 points. You need 32 to pass. Explanations appear after you submit, and you can retake the assessment.',
    questions: [
      {
        id: 'cause',
        type: 'mcq',
        prompt: 'What is the root cause of the Lab 01 vulnerability?',
        options: [
          { id: 'a', label: 'The users table has no index on username.' },
          { id: 'b', label: 'Untrusted input is concatenated into SQL and any returned row is trusted.' },
          { id: 'c', label: 'The API returns too much JSON.' },
          { id: 'd', label: 'The password is stored in plaintext.' },
        ],
        answerId: 'b',
        explanation:
          'Plaintext passwords are a separate weakness (Lab 07). The injection works because the query structure comes from user text, and the handler treats a returned row as proof of a valid login.',
        points: 10,
      },
      {
        id: 'practical',
        type: 'practical',
        prompt:
          'You are testing the secure endpoint. Which request is the best evidence that parameter binding fixed the injection?',
        scenario:
          'The secure endpoint returns 200 with { authenticated: false, matchedRows: 0 } and teaching.queryTemplate contains ? placeholders. The vulnerable endpoint returned a user for the same payload.',
        options: [
          {
            id: 'a',
            label: 'Send alice / Password123! and confirm the secure login succeeds.',
          },
          {
            id: 'b',
            label: "Send ' OR '1'='1' -- to both endpoints and compare authenticated and the SQL shown.",
          },
          {
            id: 'c',
            label: 'Hide the username field in the browser and submit the form.',
          },
          {
            id: 'd',
            label: 'Check that the secure endpoint has a longer response time.',
          },
        ],
        answerId: 'b',
        explanation:
          'A negative test with the same payload isolates the defence. The vulnerable endpoint authenticates; the secure endpoint returns no row and shows a parameterized template. A normal login only proves the happy path.',
        points: 10,
      },
      {
        id: 'short-binding',
        type: 'short',
        prompt: 'Explain why a ? placeholder prevents a quote in the input from becoming SQL syntax.',
        answerKeywords: ['template', 'separate', 'data', 'parse', 'value', 'bind'],
        modelAnswer:
          'The SQL template is fixed and parsed first. The input is sent separately and bound to the placeholder as a value, so MySQL never parses it as SQL structure.',
        explanation:
          'The key idea is separation: template versus values. The database parses only the template, then substitutes the value in the data position. A quote inside the value is just a character.',
        points: 10,
      },
      {
        id: 'not-a-fix',
        type: 'mcq',
        prompt: 'Which one is NOT a reliable fix for SQL injection?',
        options: [
          { id: 'a', label: 'Use pool.execute with ? placeholders.' },
          { id: 'b', label: 'Use a least-privilege database account.' },
          { id: 'c', label: 'Strip every apostrophe from the input with a blocklist.' },
          { id: 'd', label: 'Keep multipleStatements disabled.' },
        ],
        answerId: 'c',
        explanation:
          'Blocklists and character stripping break legitimate data and miss alternative syntax. Parameter binding addresses the mechanism. Least privilege and disabled stacked statements are useful layers, not replacements.',
        points: 10,
      },
    ],
  },

  instructor: {
    intro:
      'Use this lab to teach the difference between input filtering and structural safety. The live response is the evidence; the code comparison is the explanation.',
    notes: [
      {
        title: '20-minute teaching flow',
        body:
          'Start with a normal login and ask the class to read the WHERE clause aloud. Then type a single quote and show the syntax error. Build the comment payload one piece at a time. Finish by switching to secure mode with the same input.',
      },
      {
        title: 'Whiteboard the string',
        body:
          'Write the developer-added quotes in one colour and the user input in another. When the user adds a quote, the colour boundary breaks. This makes “input became code” visible before any tooling.',
      },
      {
        title: 'Do not teach escaping first',
        body:
          'Hand-escaping looks like a fix because the simple payload stops working. It teaches learners to patch characters rather than separate code from data. Introduce parameter binding as the default and escaping as a legacy detail.',
      },
    ],
    scenarios: [
      {
        title: 'Real-world login bypass',
        body:
          'A login query built with string interpolation lets an attacker authenticate as the first user in the table, often an administrator. The impact is account takeover, not just a failed login.',
      },
      {
        title: 'Search and filter injection',
        body:
          'The same flaw appears in search boxes, report filters, and ORDER BY clauses. A payload can read other rows, infer data through boolean responses, or change sort behaviour. Any query that uses user text is in scope.',
      },
      {
        title: 'ORM “raw” escape hatches',
        body:
          'An ORM is safe until someone calls a raw query method with interpolated SQL. Review every raw() or literal() call, and prefer bound parameters even there.',
      },
    ],
    mistakes: [
      'Escaping quotes by hand and calling it fixed.',
      'Validating only in the browser, then trusting the submitted values on the server.',
      'Assuming a WAF or a hidden form field prevents injection.',
      'Echoing raw database errors to users in production.',
      'Using an administrator database account for ordinary application queries.',
    ],
    teachBack: [
      'Explain to a partner why the password check disappears, using the executed SQL as evidence.',
      'Show one payload that works in vulnerable mode and explain why it fails in secure mode.',
      'Describe the difference between pool.query and pool.execute without looking at the code.',
      'Name one defence-in-depth control and explain why it is not the primary fix.',
    ],
  },
};
