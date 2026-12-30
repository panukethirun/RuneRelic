# Rune & Relic — Mobile Puzzle RPG Prototype
ชื่อชั่วคราว • v0.2.0 • โปรเจกต์ต้นแบบออริจินัลสำหรับตลาดไทย

## เปิดเล่นบน Mac (ไม่ต้องติดตั้ง dependency)
```sh
npm run dev
```
เปิด http://localhost:4173 ในเบราว์เซอร์ เลือกช่องติดกันหรือปัดเพื่อสลับรูน
จับคู่ 3 ชิ้นขึ้นไป: ไฟ/เงาโจมตี น้ำรักษา หินสร้างโล่ ลมสะสม Rune Burst
เมื่อชนะ เลือกพร 1 ใน 3 แล้วไปด่านต่อไป

## ทดสอบ
```sh
npm test
```
Node 22+; test ไม่ต้องใช้ npm install

## Native iOS + Android (Capacitor 8)
ต้องมีการเข้าถึง npm registry, เครื่องมือ SDK ที่เข้ากันได้ และ Capacitor runtime:
```sh
npm install
npm run native:setup
npm run ios
npm run android
```
- iOS: Xcode ที่รองรับ Capacitor 8, เลือก Team และ Bundle ID จริง, Run บนอุปกรณ์หรือ Simulator
- Android: Android Studio, SDK/JDK ตามเอกสาร Capacitor 8, Run ใน emulator หรือเครื่องจริง
- หลังแก้ www: `npm run native:sync`
- iOS ล็อกแนวตั้งแล้วใน `ios/App/App/Info.plist`; Android ยังไม่ได้ตั้ง และยังต้องทดสอบ safe areas บนเครื่องจริง
- `npm run native:setup` จะสร้างโปรเจกต์ Android ด้วย ถ้าต้องการอัปเดตเฉพาะ iOS ใช้ `npx cap sync ios`
- ค่า app ID ยังเป็น placeholder; เปลี่ยนก่อนสร้าง signing credentials/ส่ง Store
- Browser prototype ทำงาน offline จากไฟล์ในเครื่องเมื่อเปิดผ่าน local server; ยังไม่มี native builds, IAP, analytics, consent flow หรือ cloud save

เอกสาร: https://capacitorjs.com/docs/v8 • https://capacitorjs.com/docs/getting-started

## Architecture
- `www/engine.js`: pure game logic (board, match, cascade, combat, perks)
- `www/timeline.js`: animation timing and half-turn views; no combat rules
- `www/app.js`: presentation + touch/click controls, browser local combo record
- `www/style.css`: responsive portrait UI
- `tests/engine.test.js`: automated engine tests
- `tests/timeline.test.js`: checks that what is animated always adds up to the engine result
- `capacitor.config.json`: shared native shell config

## MVP direction
Audience: Thai casual players who enjoy RPG progression. Portrait 6x6 board; original fantasy world, 3 encounter run. No mandatory ads; test the core loop first. Original Cute Fantasy art and initial battle effects are included; localization Thai-first. Avoid reusing any existing game's names/assets/story/levels. Longer-term: original character art, additional enemies and perk synergies, onboarding, telemetry, platform save and release builds.

## Next milestones
1. Validate the loop on iOS and Android devices, improve touch interaction and safe areas.
2. Balance 3–5 minute rounds with 20–30 playtesters; measure tutorial completion, session count, win rate and D1/D7 retention.
3. Add character animation, sound effects, player progression and procedural encounter variety.
4. Implement privacy-aware analytics and optional rewarded ads/IAP only after playtest validation.
5. App Store / Play Store internal testing and Thai soft launch.

The iOS project is in `ios/` and builds for the Simulator. The Android project is not generated yet, and no build has been signed or run on a real device.

## Engine evaluation: Clay Engine (30 Dec 2026)
Clay is promising as an AI-first TypeScript/native game runtime: the current docs describe iOS 17+ device/simulator builds, Android ARM64 8+ APK, and Play Store AAB. It requires an Apple Silicon Mac for mobile builds, appropriate SDKs and sign-in before building. The prior mobile docs described experimental support; the newer docs are more concrete, but App Store/TestFlight submission has not been verified here.
- Official build docs: https://docs.clayengine.com/publish/build
- IAP docs: https://docs.clayengine.com/services/purchases
- Language compatibility: https://docs.clayengine.com/typescript/language-limits
- Website: https://clayengine.com

Clay's currently documented mobile IAP catalog is permanent purchases; it explicitly does not consume products. No documented recurring virtual currency, subscriptions, cross-store verification or AdMob integration was established in this review. Verify EULA, SDK extensions, and production store pipelines before committing. Existing game core is plain JavaScript; migration to Clay would involve strict TypeScript conversion and adapting UI/input to Clay's supported APIs. Keep the two implementations isolated until a proof of concept is built.

## Standalone preview
`npm run preview` creates playtest.html with HTML, CSS, JS and the embedded image atlas in one file, allowing offline play directly from a browser without opening a local HTTP port.

Verification in this workspace: nine Node tests passed, JS syntax checks passed; standalone Chrome rendering and a successful rune swap creating a shield were verified; native device builds remain unverified.

## v0.2 — Cute Fantasy art direction
- Original cozy chibi fantasy illustrations of the forest guardian, fire dragon, shadow king and fox-eared rune explorer.
- Project asset `www/assets/cute-fantasy-atlas.png` is a 2×2 image atlas generated with the built-in image generation tool; the arena and avatar show cropped quadrants.
- Warm cream, mint, wood and gold UI palette; glossy color-coded rune tiles with distinct symbols; battle feedback and compact adaptive board.
- Static illustrations for this prototype; the underlying v0.1 game engine is unchanged.

### Image generation prompt
Use case: stylized-concept. Asset type: original mobile game battle-stage art atlas for Rune & Relic, a cute fantasy puzzle RPG. Generate ONE perfectly aligned two-by-two sprite atlas with FOUR equally sized landscape panels, straight seamless hard dividing borders exactly at the half-width and half-height, no gutters or margins, no text/UI/logos. Each panel should be a complete colorful polished hand-painted 2D game illustration, not a mockup. Top left: friendly round green moss mushroom monster with cream cap, little arms and big expressive eyes, in a sunlit emerald forest clearing with soft green rays; centered subject in middle 50% of panel. Top right: charming little orange-red fire dragon guardian with round head and amber eyes, centered in a golden ancient flame shrine with soft glowing stones. Bottom left: adorable mysterious purple shadow king creature with small crown and glowing lavender eyes, centered in a deep violet enchanted castle hall, warm moonlight. Bottom right: an original brave chibi fox-eared explorer hero with teal scarf and tan leather field outfit, cheerful determined expression, centered portrait head and shoulders on mint green background. All four share a cohesive original Cute Fantasy art direction, chibi proportions, softly painted clean readable silhouettes, warm saturated colors, tasteful dimensional shading, cozy adventurous feeling rather than childish preschool art. Each enemy centered so a wide horizontal crop retains the face. No other characters, no duplicate creatures, no white border, no words, no watermark.

## v0.3 — Game feel (in progress)
- A turn now plays in order: swap, match, fall, each cascade, the player's hit, then the enemy's attack. A swap with no match slides back.
- The enemy winds up, lunges and hits; damage taken and damage blocked by the shield are shown separately.
- `engine.js` is unchanged. It resolves the whole turn first and `app.js` replays it, so timing cannot affect combat. Tune the speed in `TIMING` in `www/timeline.js`.
- The lunge uses a soft-masked copy of the atlas image until layered character art exists.
- `prefers-reduced-motion` skips the movement and keeps the numbers.
- The whole game fits one portrait screen from 320×568 up, safe areas included. Only the board shrinks and only the enemy scene grows; screens 700px high or less hide the footer.
- iOS (Capacitor 8.7.2) builds and runs in the iPhone 17e Simulator (iOS 27.2), locked to portrait. Not yet run on a real device; Android has not been generated.
- Not done yet: idle animation, sound, app icon and splash art, real-device test, Android.
