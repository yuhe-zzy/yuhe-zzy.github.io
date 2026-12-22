# Research assistant deployment

GitHub Pages runs the on-device assistant by default. No key, Cloudflare account or API call is needed until you enable the Worker. Keep `cloud_endpoint` empty until the server is ready.

## 1. Set up the Worker

Use a free [Cloudflare Workers account](https://dash.cloudflare.com/sign-up/workers) and Node.js 24. Run these commands from the **repository root**. The CLI will open your browser to sign in. Pick a workers.dev subdomain if asked.

```powershell
npx wrangler@4.176.2 login
npx wrangler@4.176.2 deploy --config _worker/wrangler.json
```

You can substitute `pnpm dlx` for `npx`. The SQLite-backed Durable Object that counts requests is created by the deployment. Keep its binding and migration in the configuration. Note the HTTPS workers.dev URL printed by the CLI.

## 2. Set the API secret

Use a dedicated project in the [OpenAI API organization](https://platform.openai.com/settings/organization/billing/credit-grants) that has the credit grant. Check its model access and balance. Create a [project API key](https://platform.openai.com/api-keys) with permission to create Responses. Do not give it to visitors or put it in a file, a command argument, GitHub, or a chat.

```powershell
npx wrangler@4.176.2 secret put OPENAI_API_KEY --config _worker/wrangler.json
```

Enter the key only at the hidden prompt. This enables billable API requests on the Worker immediately, even before the site links to it. The origin check is not authentication. To use only promotional credit, avoid adding paid balances or enabling automatic recharge; if your organization has purchased credit it may be used when grants run out.

## 3. Connect GitHub Pages

First verify that [the public paper data](https://yuhe-zzy.github.io/assets/research.json) loads as JSON. In [the Ask page](../_pages/ask.md), change only `cloud_endpoint` to your actual URL **with /ask appended**, for example:

```yaml
cloud_endpoint: "https://yu-he-research.YOUR-SUBDOMAIN.workers.dev/ask"
```

Commit and push that setting on main. Once Pages publishes, open [Ask](https://yuhe-zzy.github.io/ask/) and submit a research question. A successful answer says "Cloud AI" and links to the cited papers. A real test consumes API credit. Uncheck Cloud AI to keep new questions on-device.

## Controls and privacy

- [wrangler.json](wrangler.json) sets `MODEL` to `gpt-5.4-mini`, `REASONING` to `medium`, and `MAX_OUTPUT_TOKENS` to 1200 including reasoning. Visitors cannot override these. Set reasoning to `low` to reduce reasoning effort. Redeploy after changes.
- The shared quota resets at midnight UTC. By default it allows 100 attempts per day across the site and 10 per IP, including failed calls. Shared networks share an IP limit. These are request limits, not a dollar cap. Review [API usage](https://platform.openai.com/usage).
- The Worker stores only counters keyed by a daily IP digest. It sends the question, prior cloud question in this thread if present, selected paper ID and public notes to OpenAI with `store: false`. This does not disable provider security logs. A saved notebook is never transmitted.
- No full PDFs or file search service are required. The Worker fetches the same public paper metadata and research notes already used on the site, cached for ten minutes. With a paper selected it also includes its abstract and example. Only known paper IDs can become source links.
- Requests time out, fall back locally on failure and are never automatically retried. For a daily limit, the current page uses local answers until the next UTC day. If a model is unavailable, a grant expires, or the secret is missing, check the configuration before retrying.
- To stop billable calls, revoke the dedicated project key or run `npx wrangler@4.176.2 secret delete OPENAI_API_KEY --config _worker/wrangler.json`. Set `cloud_endpoint: ""` and publish again to hide the switch. Clearing the site setting alone does not disable the public Worker.

## Offline checks

```powershell
node --test _worker/assistant.test.mjs
npx wrangler@4.176.2 deploy --dry-run --config _worker/wrangler.json
```

These checks need no API key. See [Workers secrets](https://developers.cloudflare.com/workers/configuration/secrets/), [Durable Objects on Workers Free](https://developers.cloudflare.com/durable-objects/platform/pricing/), [model details and pricing](https://developers.openai.com/api/docs/models/gpt-5.4-mini) and [API credit grants](https://help.openai.com/en/articles/20001626-api-credits-benefit-for-eligible-chatgpt-subscriptions).
