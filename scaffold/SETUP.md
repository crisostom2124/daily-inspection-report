# Scaffold Design Check: setup

The app is at https://crisostom2124.github.io/daily-inspection-report/scaffold/

It needs a small server to hold the Claude API key and the shared records, because everything in this GitHub repository is public. Do not put a key or access code in any file here.

## 1. Anthropic API key
1. Sign in at https://console.anthropic.com
2. Add credit under Billing and set a monthly spend limit.
3. Under API Keys, create a key and copy it. It is shown once.

## 2. Cloudflare Worker
1. Create a free account at https://dash.cloudflare.com
2. Go to Workers & Pages, choose Create, then start from Hello World.
3. Name it `scaffold-check` and deploy it.
4. Choose Edit code, replace everything with the contents of `scaffold/server/worker.js`, then deploy.

## 3. Database
1. Go to Storage & Databases, then D1, and create a database named `scaffold-check-db`.
2. Open the Worker, then Settings, then Bindings. Add a D1 database binding with the variable name `DB` and select that database.

## 4. Secrets
In the Worker, go to Settings, then Variables and Secrets. Add these three as type Secret:

| Name | Value |
| --- | --- |
| `ANTHROPIC_API_KEY` | the key from step 1 |
| `ADMIN_CODE` | a long code only you know. It can add, approve and change P.E. designs |
| `TEAM_CODE` | a different code for the safety team. It can run checks |

Deploy again if asked.

## 5. Check it
Open `https://YOUR-WORKER-ADDRESS/health`. All five values must say `true`.

## 6. Connect the app
Put the Worker address in `scaffold/config.js`:

```js
window.SCAFFOLD_API = "https://scaffold-check.YOURNAME.workers.dev";
```

## 7. Give your team the link
Send this in WhatsApp. Tapping it signs them in on that phone:

```
https://crisostom2124.github.io/daily-inspection-report/scaffold/#c=TEAM_CODE
```

Open the same link with your `ADMIN_CODE` on your own phone. Do not share that one.

## Changing a code
Change the secret in Cloudflare. Everyone using the old code is asked for the new one.
