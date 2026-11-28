#!/usr/bin/env node
/**
 * Upload an Android App Bundle to Google Play and create a release with an explicit
 * in-app update priority (`inAppUpdatePriority`, 0–5), using the Google Play Developer
 * API v3 (androidpublisher). No dependencies: Node 18+ (fetch + crypto).
 *
 * Play Console's web UI cannot set the priority, and a release's priority cannot be
 * changed after it is created, so releases that need a priority must go through here.
 *
 * Usage:
 *   npm run release:android -- --priority 2 [--track internal] [--status completed]
 *        [--rollout 0.2] [--aab path/to/app-release.aab] [--notes "en-US=Bug fixes|hi-IN=सुधार"]
 *        [--key path/to/service-account.json] [--dry-run]
 *
 *   --priority   REQUIRED. 0 normal · 1 minor · 2 small features · 3 major features
 *                · 4 important bug fixes (immediate) · 5 critical (mandatory immediate)
 *   --track      internal (default) | alpha | beta | production | <custom track>
 *   --status     completed (default) | inProgress (needs --rollout) | draft | halted
 *   --rollout    user fraction 0–1 for a staged rollout (sets status inProgress)
 *   --aab        default android/app/build/outputs/bundle/release/app-release.aab
 *   --key        service account JSON; default $PLAY_SERVICE_ACCOUNT_JSON or ./play-service-account.json
 *   --dry-run    upload + validate the edit, then discard it (nothing is published)
 *   --confirm-critical  required together with --priority 5
 */
import { readFileSync, existsSync } from 'node:fs';
import { createSign } from 'node:crypto';
import { resolve } from 'node:path';

const PACKAGE_NAME = 'com.kapildevpal.hanuman_chalisa';
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';
const UPLOAD = 'https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications';

// ── args ────────────────────────────────────────────────────────────────────
const args = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) args[key] = true;
    else { args[key] = next; i++; }
}

const die = msg => { console.error(`\n✖ ${msg}\n`); process.exit(1); };

if (args.priority === undefined || args.priority === true) {
    die('--priority is required (0–5). Choose it per release; see docs/IN_APP_UPDATES.md.');
}
const priority = Number(args.priority);
if (!Number.isInteger(priority) || priority < 0 || priority > 5) die('--priority must be an integer from 0 to 5.');
if (priority === 5 && !args['confirm-critical']) {
    die('Priority 5 blocks the app until users update. Re-run with --confirm-critical if this release is a critical security/compatibility fix.');
}

const track = args.track || 'internal';
const rollout = args.rollout !== undefined ? Number(args.rollout) : undefined;
if (rollout !== undefined && !(rollout > 0 && rollout < 1)) die('--rollout must be between 0 and 1 (exclusive), e.g. 0.2');
const status = rollout !== undefined ? 'inProgress' : (args.status || 'completed');
const aabPath = resolve(args.aab || 'android/app/build/outputs/bundle/release/app-release.aab');
const keyPath = resolve(args.key || process.env.PLAY_SERVICE_ACCOUNT_JSON || 'play-service-account.json');
const dryRun = !!args['dry-run'];

if (!existsSync(aabPath)) die(`AAB not found: ${aabPath}\nBuild it first: cd android && ./gradlew bundleRelease`);
if (!existsSync(keyPath)) die(`Service account key not found: ${keyPath}\nSee docs/IN_APP_UPDATES.md → "Play Developer API access".`);

const releaseNotes = typeof args.notes === 'string'
    ? args.notes.split('|').map(p => {
        const [language, ...rest] = p.split('=');
        return { language: language.trim(), text: rest.join('=').trim() };
    }).filter(n => n.language && n.text)
    : undefined;

// ── auth (service account JWT → OAuth access token) ────────────────────────
const b64url = buf => Buffer.from(buf).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

async function getAccessToken() {
    const sa = JSON.parse(readFileSync(keyPath, 'utf8'));
    const now = Math.floor(Date.now() / 1000);
    const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claims = b64url(JSON.stringify({
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/androidpublisher',
        aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600,
    }));
    const signer = createSign('RSA-SHA256');
    signer.update(`${header}.${claims}`);
    const jwt = `${header}.${claims}.${b64url(signer.sign(sa.private_key))}`;
    const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
    });
    const body = await res.json();
    if (!res.ok) die(`Auth failed: ${JSON.stringify(body)}`);
    return body.access_token;
}

async function call(token, method, url, body, contentType = 'application/json') {
    const res = await fetch(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, ...(body !== undefined ? { 'Content-Type': contentType } : {}) },
        body: body === undefined ? undefined : contentType === 'application/json' ? JSON.stringify(body) : body,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : {};
    if (!res.ok) throw new Error(`${method} ${url.split('?')[0]} → ${res.status}: ${JSON.stringify(json.error ?? json)}`);
    return json;
}

// ── release ─────────────────────────────────────────────────────────────────
const main = async () => {
    console.log(`Package   ${PACKAGE_NAME}`);
    console.log(`AAB       ${aabPath}`);
    console.log(`Track     ${track}   status ${status}${rollout !== undefined ? ` (${rollout * 100}%)` : ''}`);
    console.log(`Priority  ${priority}${dryRun ? '   [dry run]' : ''}`);

    const token = await getAccessToken();
    const edit = await call(token, 'POST', `${API}/${PACKAGE_NAME}/edits`, {});
    const editId = edit.id;
    try {
        console.log('Uploading bundle…');
        const bundle = await call(
            token, 'POST',
            `${UPLOAD}/${PACKAGE_NAME}/edits/${editId}/bundles?uploadType=media`,
            readFileSync(aabPath), 'application/octet-stream',
        );
        const versionCode = String(bundle.versionCode);
        console.log(`Uploaded versionCode ${versionCode}`);

        const release = {
            versionCodes: [versionCode],
            status,
            inAppUpdatePriority: priority,
            ...(rollout !== undefined ? { userFraction: rollout } : {}),
            ...(releaseNotes?.length ? { releaseNotes } : {}),
        };
        await call(token, 'PUT', `${API}/${PACKAGE_NAME}/edits/${editId}/tracks/${encodeURIComponent(track)}`, { track, releases: [release] });
        console.log('Release config:', JSON.stringify(release));

        if (dryRun) {
            await call(token, 'POST', `${API}/${PACKAGE_NAME}/edits/${editId}:validate`);
            await call(token, 'DELETE', `${API}/${PACKAGE_NAME}/edits/${editId}`);
            console.log('\n✔ Dry run passed: the edit validated and was discarded. Nothing was published.');
            return;
        }
        await call(token, 'POST', `${API}/${PACKAGE_NAME}/edits/${editId}:commit`);
        console.log(`\n✔ Published versionCode ${versionCode} to "${track}" with inAppUpdatePriority ${priority}.`);
    } catch (error) {
        await call(token, 'DELETE', `${API}/${PACKAGE_NAME}/edits/${editId}`).catch(() => { });
        die(error.message);
    }
};

main().catch(e => die(e.message));
