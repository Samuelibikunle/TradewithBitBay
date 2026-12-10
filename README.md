# TradeWithBitbay

Next.js account portal with a Node.js API. New registrations are stored locally
in `.data/store.json`; the store starts empty and is created when the first
account is registered. Passwords are stored as salted scrypt hashes.

## Run locally

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Configure administrator access

Set these variables in an untracked `.env.local` file to enable the administrator
sign-in. No administrator account or credentials are preloaded.

```text
SESSION_SECRET=<a random secret of at least 32 characters>
ADMIN_EMAIL=<administrator email>
ADMIN_PASSWORD=<strong administrator password>
ADMIN_NAME=<administrator display name>
```

Use a persistent database and a dedicated secrets manager before deploying this
for multiple users. The local JSON store is intended for development on one
Node.js process. Transaction requests and approvals update account records only;
there is no live trading, banking, or payment integration.
