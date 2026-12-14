# Database setup — isolated lab instance

This project uses one MySQL 8 schema, `security_lab`. The app connects as `lab_app`, a
least-privilege account that can read and write rows but cannot change the schema.

To keep setup independent of your main MySQL service, the active configuration is an **isolated
MySQL instance**:

| Item | Value |
|---|---|
| Server | the MySQL 8 binaries already installed at `C:\Program Files\MySQL\MySQL Server 8.0` |
| Data directory | `database/.labdb/data` (gitignored, dummy data only) |
| Address | `127.0.0.1:3307` — loopback only |
| App account | `lab_app` / generated password, stored only in `server/.env` |
| Tables | the same 9 tables from `setup.sql` |
| Main service | `MYSQL80` on port 3306 is **not used** by this project |

The app never uses `root`. The isolated instance's `root` account has an empty password but accepts
connections only from this machine; that is acceptable for a local dummy lab.

---

## Start and stop

```bat
rem start (runs in a minimised window)
database\start-lab-db.cmd

rem check
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqladmin.exe" -h 127.0.0.1 -P 3307 -u root ping

rem stop
database\stop-lab-db.cmd
```

Start it before `cd server && npm run dev`. The API does not start MySQL for you, and it reports
`database: "down"` honestly when the instance is stopped.

Verify the app account:

```bat
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -h 127.0.0.1 -P 3307 -u lab_app -p ^
  security_lab -e "SELECT username, role FROM lab01_users;"
```

Use the password from `server/.env` (`DB_PASSWORD`). Expected rows: `alice`, `bob`, `teacher`,
`admin`.

---

## If you delete `database/.labdb`

The data directory holds only dummy rows, so it can be recreated. The one-time procedure is:

1. Create an empty `database/.labdb/data` folder.
2. Initialise it with the installed binaries:

   ```bat
   "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe" --no-defaults ^
     --initialize-insecure ^
     --basedir="C:\Program Files\MySQL\MySQL Server 8.0" ^
     --datadir="...\database\.labdb\data"
   ```

3. Start it with `database\start-lab-db.cmd`.
4. Copy `setup.sql`, replace all `__LAB_DB_PASSWORD__` placeholders with a new local password
   (16+ characters, letters/digits and `_ - .` only), and run it as the isolated `root`:

   ```bat
   "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -h 127.0.0.1 -P 3307 -u root ^
     < "...\database\setup.sql"
   ```

5. Put the same password into `server/.env` as `DB_PASSWORD`, keep `DB_PORT=3307`, and restart the
   API.

> Do not paste the password into chat or commit it. `server/.env` is gitignored.

---

## Option B — use your main MySQL service instead

If you prefer the `MYSQL80` service on port 3306:

1. Replace `__LAB_DB_PASSWORD__` in `setup.sql` (all occurrences) with a local password.
2. Run `setup.sql` as `root` in Workbench or the command line.
3. Set `DB_PORT=3306` and the same `DB_PASSWORD` in `server/.env`.
4. Restart the API and confirm `GET /api/health` reports `database: "up"`.

Never reuse a real password; this account is for dummy lab data only.

---

## Resetting experiments

`reset.sql` deletes experiment rows and restores the dummy seeds. It does not drop tables, users, or
grants. Against the isolated instance:

```bat
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -h 127.0.0.1 -P 3307 -u root ^
  < "...\database\reset.sql"
```

Uploaded files are stored on disk, not in MySQL. Delete the contents of
`server/src/storage/uploads/` if you want those gone too (keep the folder).

---

## Safety reminders

- Never reuse this password. It is a local training credential.
- Keep MySQL on `127.0.0.1`. Do not open port 3307 in the firewall.
- Do not put real data in this database.
- If the password leaks (chat, screenshot, commit), replace it in `setup.sql`, re-run it, and update
  `server/.env`.
