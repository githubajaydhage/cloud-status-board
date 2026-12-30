# Cloud status board

**Live: https://githubajaydhage.github.io/cloud-status-board/**

When something breaks, the first question is whether it is you or a service you depend on. This page answers it: 22 services, read live from their own status pages every minute, with the incidents of the last 30 days.

- Choose the services you use. The choice is kept in the link, so a team can share it: `?watch=github,docker,gcp`
- Get a browser notification when a status changes while the page is open
- A status page that does not answer is shown as silent, never as healthy

## Architecture

There is no server. Your browser asks every status page itself, so nothing can go down together with the services it watches. On the page you can click through the same map, with the code behind every part: https://githubajaydhage.github.io/cloud-status-board/#architecture

```mermaid
flowchart LR
  link["Your choice"]
  list["List of services"]
  feeds["Status pages"]
  you["You"]
  page["The page"]
  reader["Reader"]
  google["Google Cloud"]
  bell["Notification"]
  history["Last 30 days"]
  link --> page
  list --> page
  you --> page
  page --> reader
  reader --> feeds
  reader --> google
  page --> bell
  reader --> history
```

**Follow a check, step by step**

1. You open the page. It looks in the address which services you want to see.
2. It asks all of them at the same time, directly from your browser.
3. Each answer becomes the same shape. No answer within 12 seconds is shown as silent, never as healthy.
4. The headline counts what reports a problem, and says how many did not answer.
5. Then the strips fill in, so you see whether this service often has trouble.
6. A minute later it all happens again. If something changed, you get a message.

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
