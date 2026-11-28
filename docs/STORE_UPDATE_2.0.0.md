# Store update checklist: Hanuman Chalisa 2.0.0 (versionCode 24)

This lists everything to update in **Google Play Console** and **App Store Connect** for version 2.0.0. It covers the new Mandir, the Chalisa audio recitation, the Status Maker, daily reminders, the new ads placements and in-app updates.

---

## 0. Before you publish: fix these licensing risks

| Item | What it is | Risk | What to do |
|---|---|---|---|
| `assets/audio/hanuman_chalisa.mp3` | Chalisa recitation, downloaded from a music site (Mr-Jat.in) | Copyright claim or takedown on Google Play; App Store rejection under **Guideline 5.2** | Replace it with a recording you own or have a written licence for. Keep the same file name |
| `assets/mandir/murti_panchmukhi.png`, `murti_salasar.png`, `assets/sounds/shankh.mp3` | Made with ElevenLabs on the **free plan** | The free plan isn't licensed for commercial use, and this app shows ads | Upgrade the ElevenLabs plan before release, or replace the files |
| `murti_hanuman.png`, `murti_balhanuman.png`, `temple_bg.jpg`, `thali_*.png` | Images you supplied | Only a risk if you don't hold the rights | Keep proof that you own them or have permission |

---

## 1. Release notes ("What's new")

Use the same text on both stores. Google Play allows 500 characters per language.

**English (en-US)**
```
Version 2.0 – a whole new experience 🚩
• New Mandir home: Salasar Balaji, Panchmukhi, Bal Hanuman and more
• Do aarti, offer flowers, blow the shankh, ring bells and apply sindoor
• Earn punya and unlock flowers and aarti plates
• Listen to the Hanuman Chalisa while you read
• New reading mode with auto-scroll and light/dark
• Status Maker: share Jai Shri Ram statuses on WhatsApp
• Daily reminders at 8 AM and 6 PM
• New Stats screen and a refreshed Jaap counter
```

**Hindi (hi-IN)**
```
संस्करण 2.0 – बिल्कुल नया अनुभव 🚩
• नया मंदिर: सालासर बालाजी, पंचमुखी, बाल हनुमान
• आरती करें, फूल चढ़ाएं, शंख बजाएं, घंटी और सिंदूर लेप
• पुण्य कमाएं और नए फूल व आरती थाली अनलॉक करें
• पढ़ते हुए हनुमान चालीसा सुनें
• नया पाठ मोड: अपने आप स्क्रॉल, लाइट/डार्क
• स्टेटस मेकर: WhatsApp पर जय श्री राम स्टेटस शेयर करें
• रोज़ सुबह 8 और शाम 6 बजे रिमाइंडर
• नया आँकड़े पेज और बेहतर जाप काउंटर
```

---

## 2. Store listing text

### Short description (Google Play, 80 characters max)
- **en:** `Hanuman Chalisa with audio, virtual Mandir, aarti, jaap counter & status maker`
- **hi:** `ऑडियो सहित हनुमान चालीसा, मंदिर दर्शन, आरती, जाप और स्टेटस मेकर`

### Full description: add this section near the top (keep your existing text below it)
```
🛕 MY MANDIR – your temple in your pocket
Have darshan of Salasar Balaji, Panchmukhi Hanuman, Shri Hanuman Ji and Bal Hanuman.
Do aarti with a lit thali, offer marigold, rose or jasmine flowers, blow the shankh,
ring the temple bells and apply sindoor with your finger.

🎧 LISTEN WHILE YOU READ
Play the Hanuman Chalisa recitation from a floating player and read along.
Reading mode hides distractions and offers auto-scroll, text size and light/dark.

🪙 EARN PUNYA
Every aarti, flower, shankh, bell and offering earns punya points.
Spend them to unlock new flowers and aarti plates. Track your streak on the Stats screen.

📲 STATUS MAKER
Create beautiful Jai Shri Ram, Tuesday and Hanuman Jayanti statuses with your name
and share them on WhatsApp and Instagram.

⏰ DAILY REMINDERS
A gentle reminder at 8 AM to read and at 6 PM to listen to the Hanuman Chalisa.
```
Add the same section in Hindi to the hi-IN listing.

### Keywords (App Store, 100 characters max)
```
hanuman,chalisa,bajrang,bali,aarti,mandir,jaap,ram,bhakti,sundarkand,status,salasar,balaji
```

---

## 3. Screenshots

Ready-made Play Store screenshots are in **`store-assets/play/`** (1080×1920, portrait):

| File | Shows |
|---|---|
| `01_mandir.png` | Mandir home with Salasar Balaji |
| `02_aarti.png` | Aarti, flowers and the puja buttons |
| `03_chalisa.png` | Chalisa reading with the audio player |
| `04_status.png` | Status Maker |
| `05_stats.png` | Punya and stats |
| `06_jaap.png` | Jaap counter |

- **Google Play:** upload 2–8 phone screenshots. Order them as above, because the first 3 matter most.
- **Feature graphic:** Google Play needs a 1024×500 feature graphic. If yours shows the old design, update it to the Mandir.
- **App Store:** needs 6.9" (1320×2868) and 6.5" (1284×2778) screenshots. Take them on an iPhone simulator, or resize these images onto an iPhone-shaped canvas.

---

## 4. Google Play Console

### 4.1 Release
1. **Build:**
   ```sh
   cd android && ./gradlew bundleRelease
   ```
   The AAB is at `android/app/build/outputs/bundle/release/app-release.aab`. It's signed with the Veerexa upload key (SHA1 `18:8D:BB:…:50:7F`).
2. **Upload with an in-app update priority** (see `docs/IN_APP_UPDATES.md`). For this feature release, **priority 3** shows the prominent "new version" card:
   ```sh
   npm run release:android -- --priority 3 --track internal     # test first
   npm run release:android -- --priority 3 --track production --rollout 0.2
   ```
   If you upload in Play Console instead, the priority will be 0.
3. **Paste the release notes** from section 1.

### 4.2 App content: review each item
| Section | Change in 2.0.0 | What to answer |
|---|---|---|
| **Data safety** | No new data leaves the phone. Status images are created and shared on the device. Punya, stats, sindoor and flowers are stored only on the device. Notifications are local, with no server | Keep your existing answers for **AdMob** (device or other IDs, app interactions, diagnostics; shared with Google for ads). Add nothing for the new features |
| **Ads** | Still contains ads. New banners on Mandir, Jaap, Stats and Chalisa | "Yes, my app contains ads" (unchanged) |
| **Permissions** | Notifications (`POST_NOTIFICATIONS`) are now used for **daily reminders**. Audio playback adds `MODIFY_AUDIO_SETTINGS`. **No microphone, no background location, no foreground service** | Nothing to declare: none of these are restricted permissions |
| **Content rating** | Religious content, no violence. Sound effects and a recitation | Re-run the questionnaire only if Play asks; the answers stay the same |
| **Target audience** | Unchanged | — |
| **Foreground service** | None (background audio is off) | Nothing to declare |

### 4.3 Things Play may flag
- **Copyright on the audio**: see section 0.
- **Ad placement**: the Mandir banner sits below the temple, away from the puja buttons, which follows AdMob's accidental-click policy. Don't move it next to buttons.

---

## 5. Apple App Store Connect

1. **Version:** `2.0.0`. EAS increments the build number automatically (`appVersionSource: remote`).
2. **Build and upload:**
   ```sh
   eas build -p ios --profile production
   eas submit -p ios --latest
   ```
   The iOS build image is now `latest`, for SDK 58.
3. **What's New:** use section 1.
4. **App Privacy:** no change for the new features. AdMob stays as declared. The app **doesn't ask for tracking (ATT)**, so iOS ads are non-personalised. If you later want personalised ads, add `NSUserTrackingUsageDescription` and the ATT prompt, and update App Privacy to "Used to track you".
5. **Guideline 5.2:** Apple rejects apps containing music or recitations without a licence. **Replace `hanuman_chalisa.mp3` before submitting** (section 0).
6. **Review notes**, to paste:
   ```
   No login required. Devotional app: Hanuman Chalisa text and audio recitation,
   a virtual temple (tap the puja buttons on the Home tab), a jaap counter and a
   status-image maker (Home → share icon). Notifications are local daily reminders.
   ```
7. **iOS banners don't show yet:** `src/ads/config.ts` has no iOS **banner** unit ID (`ios: undefined`), so iOS shows only the native ad. Create a banner unit for the iOS app in AdMob and add it before release if you want iOS banner revenue.

---

## 6. Summary of user-visible changes (for your own records)

| Area | 1.9.4 | 2.0.0 |
|---|---|---|
| Home tab | List of links | **Mandir** (Salasar Balaji first): aarti, flowers, shankh, bells, sindoor, offerings |
| Points | — | **Punya**, unlocks (gulab/mogra 51/108, brass/five-diya plate 51/108) |
| Chalisa | Text only | **Audio recitation** (floating player), reading bar, auto-scroll, light/dark |
| Sharing | WhatsApp link | **Status Maker** (image + name + app link) |
| Reminders | 6 AM, iOS only (did not fire on Android) | **8 AM read + 6 PM listen**, both platforms, opens the Chalisa |
| Stats | Jaap only | Punya, 7-day chart, puja counts, next unlock, jaap and sankalp |
| Updates | Flexible only | **Priority-based in-app updates** (0–5) |
| Ads | Chalisa banner, Home native ad | + compact banners on Mandir, Jaap, Stats |
| Tech | Expo SDK 57 | **Expo SDK 58**, React Native 0.88 |
