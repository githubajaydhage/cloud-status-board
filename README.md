# Cloud status board

**Live: https://githubajaydhage.github.io/cloud-status-board/**

When something breaks, the first question is whether it is you or a service you depend on. This page answers it: 22 services, read live from their own status pages every minute, with the incidents of the last 30 days.

- Choose the services you use. The choice is kept in the link, so a team can share it: `?watch=github,docker,gcp`
- Get a browser notification when a status changes while the page is open
- A status page that does not answer is shown as silent, never as healthy

## How it works

There is no server. The browser reads each public status feed directly, so there is nothing to run and nothing that can go down together with the services it watches. `src/status.mjs` turns the feeds into one shape, `src/providers.mjs` lists the services.

AWS and Azure are missing because they offer no feed that a web page may read.

## Run it

```
npm test
npm run build && python3 -m http.server -d dist 8000
npm run live     # asks every status page once, in the terminal
```

To add a service that uses Statuspage, add one line to `src/providers.mjs`.
