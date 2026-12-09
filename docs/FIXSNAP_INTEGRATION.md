# FixSnap integration gate

The uploaded FixSnap browser widget runs on `/device-care` in the local development preview. Open it on the device you want to test. Choose **Use another device** when the affected phone cannot run a browser. In that mode, describe the affected phone and optionally add photos. Camera, microphone and motion support varies by browser, and physical phones generally need an HTTPS preview URL.

At the symptoms step, select **View sample report** for a labelled example with no Gemini call. For a live report, add a server-only `GEMINI_API_KEY` to the ignored `.env.local` file and restart the development server. Set `FIXSNAP_GEMINI_MODEL` if the default model is unavailable to your Gemini project. Live report requests send the submitted symptoms, observations and photos to Gemini. OneARBTech does not save reports or photos in this preview.

## Required source review

### Hosted Netlify preview

Enable project visitor protection in Netlify first. For a separate staging project, protect production and previews since its main URL is a production deploy in Netlify terminology. For a pull-request preview on the live project, protect previews only.

Set `FIXSNAP_PREVIEW_PASSWORD` to a random password of at least 24 characters in that deploy context, with both runtime and build access so Next.js middleware and server routes can read it. Set `GEMINI_API_KEY` as a Functions-only secret for the same context. Redeploy and sign in to the app prompt as `fixsnap` using the preview password. Verify anonymous Device Care and diagnostic requests are blocked before testing a real report. Keep the preview password out of the public launch environment.

Inspect the archive's license, framework, API routes, persistence model, image handling, provider calls, secrets, tests, and migrations. Map every report to exactly one authenticated OneARBTech customer and optionally one repair request.

## Minimum launch controls

- Replace the development identity switcher with real server-verified authentication.
- Enforce report ownership on every read, update, reset, export, and repair conversion. Audit administrator overrides; merchants may only see reports attached to authorised repair requests.
- Validate payloads, constrain image type and size, strip unsafe metadata, and use private persistent object storage with short-lived signed URLs.
- Apply durable shared rate limits to report creation, uploads, analysis, reset, and conversion. In-memory counters are insufficient on a distributed runtime.
- Never expose provider keys or signing secrets through `NEXT_PUBLIC_` variables.
- Use a one-time, expiring, single-use pairing token for a second capture device. It must not inherit the user's account session.
- Reset partial answers, uploads, and derived analysis transactionally. Test empty, partial, complete, expired, replayed-token, and cross-user cases.
- Map report to repair transactionally and idempotently. Store a unique diagnostic report reference and an audit record; never accept ownership from client input.
- Define consent, retention, export, and deletion rules for diagnostic data and photos.

## Deployment boundary

The marketplace can run on Netlify after production authentication and PostgreSQL are added. A FixSnap backend needing long jobs, WebSockets, local disk, or an always-on process requires a separate persistent service. Stateless functions are suitable only after the actual source is checked against runtime and payload limits.
