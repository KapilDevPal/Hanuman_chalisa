# Google Play in-app updates by release priority

The Android app reads each Play release's `inAppUpdatePriority` (0–5) and picks the update flow from it. iOS, web and Expo Go are unaffected: the update code never loads there.

## How it works

| Priority | Meaning | What the user sees |
|---|---|---|
| 0 | Normal update | Flexible: "Update / Later" dialog, download in the background |
| 1 | Minor improvements | Flexible (same as 0) |
| 2 | Small feature updates | Flexible with a prominent full-width "new version" card |
| 3 | Major feature updates | Prominent card (same as 2) |
| 4 | Important bug fixes | Immediate: Play's full-screen update. The user can cancel; it asks again on the next app launch |
| 5 | Critical security or compatibility fixes | Mandatory immediate: the app is blocked behind an "Update required" screen until the update is installed |

**When it checks:** on app launch, and each time the app comes back to the foreground. Resume checks run at most once a minute, except while a mandatory update is pending.

**What it does in each situation:**
- **Flexible download finished** (even while the app was closed): "Update ready → Restart now / Later". After "Later", Play installs it the next time the app is closed, and the app doesn't ask again for 6 hours.
- **Immediate update interrupted** (app killed or backgrounded during Play's update screen): resumed on the next launch or resume.
- **"Later" on a flexible or prominent update:** remembered per version, for 72 h (flexible) or 24 h (prominent). Settings → "Check for updates" ignores this and asks right away.
- **Offline or a Play error:** treated as "no update" and stays silent. A manual check says it couldn't reach Google Play. The mandatory screen shows a retry button.
- **Play doesn't allow the preferred update type:** immediate falls back to the prominent flexible flow, and flexible falls back to immediate.

**Where to change the behaviour:** edit [`src/services/updatePolicy.ts`](../src/services/updatePolicy.ts) to change the thresholds and reminder intervals. It's JavaScript only, so no native rebuild is needed.

### Files

| File | Role |
|---|---|
| `src/services/updatePolicy.ts` | Priority → mode mapping, reminder intervals |
| `src/services/inAppUpdates.ts` | Wrapper over Play Core (`getUpdateInfo`, start flexible/immediate, progress, install) |
| `src/services/updateController.ts` | The flow: launch/resume checks, prompts, snooze, resume, errors |
| `src/components/InAppUpdateHost.tsx` | Mounted in `App.js`; renders the prominent card and the mandatory blocker |
| `src/hooks/useInAppUpdates.ts` | Settings → "Check for updates" |
| `patches/sp-react-native-in-app-updates+2.0.0.patch` | Native fixes (below) |
| `scripts/play-release.mjs` | Uploads an AAB and creates a release with a priority |

### Dependencies

**No new runtime dependency.** The app already used `sp-react-native-in-app-updates`, which wraps Google's official Play Core library `com.google.android.play:app-update`. One dev dependency was added: `patch-package`. It runs on `postinstall`, so EAS Build and local builds apply the patch automatically.

The patch fixes two gaps in the library's Android module:
1. **Finished downloads:** `checkNeedsUpdate` now also returns `installStatus`, so the app can see a flexible download that finished while it was closed.
2. **Interrupted immediate updates:** `startUpdate(IMMEDIATE)` now resumes an update in `DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS`, as Google's guidance requires. The original refused to start it.

## Setting the priority for a release

The priority **must be set when the release is created**:
- **Play Console's web UI can't set it.** A release uploaded there gets priority **0**.
- **It can't be changed later.** To change it, ship a new release.

There is no automated Play pipeline in this project yet: Android is built with `./gradlew bundleRelease`, and `eas submit` is set up only for iOS. Use the release script, which calls the Play Developer API (`edits.bundles.upload` → `edits.tracks.update` → `edits.commit`).

### One-time: Play Developer API access
1. **Create the service account:** in Google Cloud Console, enable the **Google Play Android Developer API**, then create a **service account** and a **JSON key** for it.
2. **Give it access in Play Console:** go to **Users and permissions** → **Invite new user** → enter the service account's email. Give it access to this app with **Release to testing tracks** (plus **Release to production** if you'll publish to production).
3. **Save the key:** put the JSON in the project root as `play-service-account.json`. It's gitignored. Or point `PLAY_SERVICE_ACCOUNT_JSON` at it.

### Each release
1. **Bump the version** in `app.json` (`version`, `android.versionCode`) and in `android/app/build.gradle` (`versionCode`, `versionName`). Each upload needs a new versionCode.
2. **Build the bundle:**
   ```sh
   cd android && ./gradlew bundleRelease && cd ..
   ```
3. **Choose the priority** for this release using the table above. **Don't use 5 unless users must stop using the old version.** The script refuses `--priority 5` unless you also pass `--confirm-critical`.
4. **Upload and publish:**
   ```sh
   # check everything without publishing
   npm run release:android -- --priority 2 --track internal --dry-run

   # publish to internal testing
   npm run release:android -- --priority 2 --track internal --notes "en-US=New Mandir|hi-IN=नया मंदिर"

   # staged production rollout to 20%
   npm run release:android -- --priority 3 --track production --rollout 0.2
   ```

The script sends this release configuration (the example is versionCode 88 at priority 5):
```json
{ "versionCodes": ["88"], "inAppUpdatePriority": 5, "status": "completed" }
```

## Testing on the internal testing track

In-app updates only work for **builds installed from Google Play**: internal testing, internal app sharing, or a closed track. Builds from `expo run:android`, sideloaded APKs and Expo Go never see an update.

### Setup
1. **Publish the old version:** upload version **N** to the internal track (any priority) and install it on a test phone from the Play opt-in link. The phone's Google account must be a tester.
2. **Publish the new version:** upload version **N+1** to the same track with the priority you want to test:
   ```sh
   npm run release:android -- --priority <p> --track internal
   ```
3. **Make Play notice it:** on the phone, open the Play Store app → the app's page. Close and reopen it until Play shows the update. Play caches update info for a while.
4. **Test:** open the app (installed version N) and check the behaviour.

Each scenario needs a fresh N → N+1 pair. Bump the versionCode each time and keep reinstalling version N, for example through the internal app sharing link of version N.

### Scenarios

| # | Scenario | How | Expected |
|---|---|---|---|
| 1 | No update | Installed version is the newest on the track | Nothing shown. Settings → Check for updates → "You're on the latest version" |
| 2 | Priority 0 | Publish N+1 with `--priority 0` | "Update available" dialog. Later → not shown again for 72 h |
| 3 | Priority 3 | `--priority 3` | Full-width "new version" card. Update → Play's flexible consent sheet, then a background download |
| 4 | Priority 4 | `--priority 4` | Play's full-screen immediate update. Cancel → app usable. Asks again after a cold restart |
| 5 | Priority 5 | `--priority 5 --confirm-critical` | Full-screen update. Cancel → "Update required" blocker that can't be dismissed (Back is ignored) |
| 6 | Flexible download completed | Scenario 2 or 3 → Update; wait | "Update ready → Restart now". Restart → app relaunches on N+1 |
| 7 | Immediate interrupted | Scenario 4 or 5 → start the update, press Home, swipe the app away, reopen | Play's update screen resumes |
| 8 | User cancels | Back out of any Play dialog | Flexible: snoozed. Immediate: next launch. Mandatory: blocker |
| 9 | Resume with pending update | Scenario 6, but leave the app during the download and return after it finishes | "Update ready" shown on return |
| 10 | No internet | Airplane mode, then open the app / tap Check for updates / open the mandatory blocker | Silent. Manual check: "Couldn't reach Google Play". Blocker: error and Retry |

### Logs
`adb logcat | grep -i InAppUpdates` shows the app's warnings, and Play Core logs under `PlayCore`.

## iOS
Nothing changes on iOS. `inAppUpdates.isSupported()` returns false there, so `InAppUpdateHost` renders nothing and the native module isn't loaded. The patch only touches the library's Android Java sources.
