# web — Next.js dashboard

Frontend for the Cybersecurity Vulnerability Training Lab. Part of the root project; read the
[root README](../README.md) first, including the local-only safety rules.

- Next.js 16 App Router, JavaScript only, no Tailwind.
- Runs on `http://127.0.0.1:3000` — `dev` and `start` pass `--hostname 127.0.0.1`.
- Talks to the API at `http://127.0.0.1:4000` (`NEXT_PUBLIC_API_BASE_URL` in `.env.local`).
- Progress and API status are read from the API; when the API or MySQL is unavailable the UI shows
  a warning instead of fake data.

```bash
npm install
npm run dev     # http://127.0.0.1:3000
npm run lint
npm run build
```

Pages: `/` dashboard, `/labs/[slug]` lab shell (ten sections), `/learn/cors`, `/learn/mysql`,
`/learn/glossary`. Hands-on panels and quizzes are placeholders until Phases 4–7.
