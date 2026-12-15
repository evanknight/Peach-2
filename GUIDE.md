# Peach 2 local guide

The repository README is preserved from commit 66efcbd. This is an independent reimplementation informed by [Peach’s App Store description](https://apps.apple.com/us/app/peach-share-vividly/id1067891186). All sample relationships and conversations are fictional.

## Run locally

Use Node 24.2 or newer. No package install, account connection, or environment variables are needed.

```sh
npm start
```

Open http://127.0.0.1:3000 and use Ctrl+C to stop the server. It listens on loopback. Another device cannot reach this address.

* Signed out, you’re Alex in a sandbox. Try typing **draw** and pressing Enter, or tap the sparkles. Try **shout**, **gif**, **rate**, **dice**, **song**, **movie**, **game**, **here**, **mood**, **date**, **time**, **goodmorning** and **goodnight**. Use the light bulb for prompts. Attach one photo, drawing, animated GIF or shout per post.
* Open a friend to see their stream and send a gesture. Green dots mean a post in the last 30 minutes. Find Nina’s request under Friends. Demo requests to other profiles stay pending. The demo has no automated users.
* The account menu lets you edit your profile, view saved posts and sign in or out. Home refreshes the feed. Friends and Activity fetch changes too. There is no live push. Saved bookmarks stay in this browser for each account.
* The sandbox stores its data in localStorage per browser profile and origin. Clearing site data resets it. Private windows, other devices, other ports and different hosts get independent demos. There is no migration from the demo into an account. Large attachments can exhaust browser storage.

## Private local accounts

Only when ready to create real local invites, stop the server and run `node invite.js` once per person. Start the server again. Each invocation prints one single-use bearer code. Give each recipient only their own code in private. No real codes ship in the repository. The local and Vercel databases are independent.

1. Choose **Join**, enter a display name and invite, then save the private key shown once in a password manager. The server creates a unique handle. Names can repeat.
2. For a second account, use a separate browser profile or an incognito window. Ordinary tabs share a session. Open **Friends → Add friends**, find the other name and send a request. Accept from Friends in the other profile. Refresh Home to see shared posts.
3. For future visits use **Join → Sign in with your key**. The key alone grants access. Keep it secret. Invites cannot be reused for sign-in or recovery.
4. If you lose the key while signed in, use the account menu’s **Replace sign-in key**. Save the replacement immediately. This invalidates the old key and all prior sessions. Sign out revokes the current session only. With neither a key nor a valid session, there is no recovery flow. A fresh invitation creates a separate account without old data. There is no verified email, Google login or name-based reset.

Keys and session identifiers use 32 random bytes. The server persists SHA-256 digests for invites, keys and session identifiers. Sessions expire after seven days, with up to eight active sessions per account. Cookies are HttpOnly and SameSite=Strict, with Secure on Vercel. Local HTTP is for loopback testing only. The API checks request origin when supplied and requires a custom header. Treat the database and backups as private. Content is stored in plaintext.

Signed-in members can see directory names, handles, bios and profile photos. Only an author and their current accepted friends can fetch or interact with that author’s posts. Everyone who can read a post can see its likes and comments, including those by people outside their own circle. Removing a friend ends future access on the server. It cannot erase already loaded pages, screenshots, old interactions or activity notices.

## Storage and verification

Local state lives in ignored `.data/social.json`. One server process performs conditional writes via a flushed temporary file and atomic rename. Stop it before copying or restoring the file. Never serve the repository root as a static site. No automatic backups.

```sh
npm test
npm run build
node checks/browser.cjs
```

The first two commands use only Node. The optional browser check uses installed Playwright and Google Chrome. Make Playwright available on the Node module search path to run it. Tests use temporary accounts and remove their test databases. They cover invite races, session security, friend permissions, local restart, a simulated Redis endpoint, two browser accounts, composing and the static subpath. The build replaces generated `dist/` only.

## Future GitHub Pages preview

The [manual Pages workflow](.github/workflows/pages.yml) tests, builds and uploads only `dist/`. After approval, the workflow must be pushed to the default branch, GitHub Actions selected as the Pages source, and the workflow manually dispatched. See [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Expected path is `https://evanknight.github.io/Peach-2/`. Treat the entire static site as public. It disables the API and account controls. Sharing between people requires the server version.

## Future Vercel preview

No hosting setup has been performed. Importing a Git repository can trigger an immediate deployment. Wait until authorized. Review [Vercel’s GitHub integration](https://vercel.com/docs/git/vercel-for-github) and [project configuration](https://vercel.com/docs/project-configuration/vercel-json) first.

1. Prepare a dedicated persistent Upstash Redis database with no eviction for the preview. Use a separate database per trust environment. Never expose these secrets to untrusted branch builds. Use the server-only integration variables `KV_REST_API_URL` and `KV_REST_API_TOKEN` with read/write access. A complete `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` pair takes precedence. Never mix pairs. Production and Preview share all accounts and invites if connected to the same database because both use `peach:v1`. Isolate Preview before testing. The function uses the [Upstash REST API](https://upstash.com/docs/redis/features/restapi) with GET and an atomic EVAL comparison before each write.
2. Only when ready, run `node invite.js --hash-only` locally once for each intended recipient. This prints a code and its SHA-256 digest without touching local state. Keep the codes private. In the new database’s Redis console initialize the following key once, replacing the digest placeholders with just the hexadecimal hashes. NX protects existing data. Never overwrite an existing database. To add later invites, pause writes and append only new digests to the existing invites array with a trusted administrative tool.

```text
SET peach:v1 '{"users":[],"posts":[],"events":[],"sessions":[],"accounts":[],"invites":["FIRST_DIGEST","SECOND_DIGEST"]}' NX
```

3. Once approved, connect only this repository to Vercel. Keep main as the production branch. Create a trusted non-production branch for the shared preview and scope the two Preview variables to that branch alone. Trigger a fresh deployment after adding variables. The default production build will have no shared storage unless configured separately. Use the repository root, Other framework, static output `public` and no build command, as in vercel.json. Do not use the Pages build for Vercel. Vercel serves the Node function at `/api/social`. Select Node.js 24.x. Allow at least 10 MB per Redis request because the comparison sends both previous and new JSON documents. Place the function near the database. Check project protection settings so both intended testers can reach the same trusted preview URL. Cookies are host-specific. Changing preview URL can require signing in again.
4. Verify with disposable invites on the hosted environment before sharing real ones. Test signup, reload, logout, friend acceptance, comments, removal and key rotation. The hosted environment, Redis Lua execution and GitHub workflow have not been tested live.

### Preview boundaries

The database is one JSON document with inline media. Each update reads and conditionally replaces it. Most writes stop at 2.85 MB, reserving space under a 3 MB total cap for account and cleanup operations. Individual image data URLs are limited to 1.4 million characters. A few large photos can fill the preview. Delete large posts to free space. Verify the provider's request limits before use. This design is for a small trusted group. Before wider use, add rate limits, verified recovery, abuse controls, backups, indexed records, pagination and private object storage.

Magic words use a small bundled GIF library and manual song, location and entertainment entries. There is no music recognition, device integration, external GIF search, Peachball, synchronized presence, push notification service or import from original Peach. Photos are resized and converted to JPEG. This is not a pixel-for-pixel archive.

## Asset provenance

* Demo portraits in `public/portraits.js`, the peach and wand illustrations in `public/app.js`, and the three animated heart GIFs in `public/assets/` were made for this project from original vector shapes. No remote avatar requests are made.
* `coast.jpg` is an AI-generated sunset created for Peach 2 with OpenAI image generation. The caption describes a fictional scene.
* `public/icons.js` contains selected [Lucide](https://lucide.dev/) icon paths. The [ISC and MIT notices](public/assets/lucide.txt) accompany the assets.
* `font.ttf` is the unmodified [Nunito variable font](https://github.com/google/fonts/tree/main/ofl/nunito), distributed with its [SIL Open Font License 1.1](public/assets/OFL.txt). Emoji use system fonts.
