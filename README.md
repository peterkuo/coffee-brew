# Coffee Brew

Live site (pending GitHub Pages deployment): `https://peterkuo.github.io/coffee-brew/`
Directory: `https://peterkuo.github.io/webApps/`

A free, offline-first pour-over coffee ratio calculator and voice-guided step timer for **Hario V60**, **AeroPress**, and **French Press**. No ads, no paywalls, no accounts, and zero runtime external dependencies.

> Current release: `v001 · Beta` (product UI in English & Traditional Chinese; shell, help, install guide, and directory labels cover 18 languages).

## Features

- **6 built-in classic recipes (no paywall):**
  - **V60:** Classic Balanced (1:16, 45s bloom + two pours), 4:6 Method (1:15, five equal pours)
  - **AeroPress:** Daily Standard (1:14, 2:00), Clean Gentle Cup (1:18, 3:00)
  - **French Press:** Classic Immersion (1:15, 5:00), Clean Settled Cup (1:16, 9:45)
- **Bidirectional ratio calculator:** Adjust coffee dose (`g`), total water (`ml`), ratio (`1:10`–`1:20`), or water temperature (`°C` / `°F`). Every pour step recalculates automatically with integer rounding and zero drift on the final pour weight.
- **Voice-guided step timer:** Drift-corrected monotonic timing with Web Speech API voice cues, synthesized Web Audio ceramic chimes (no external audio files), Screen Wake Lock support, previous/skip step controls, and double-tap confirmation on Reset.
- **Shareable recipes:** Copy a readable recipe summary with a parameter deep link (`#method=...&recipe=...&dose=...&ratio=...&temp=...`).
- **Local brew log & JSON backup:** Save bean names, ratings (1–5), and tasting notes locally with 4-second Undo on delete, one-click reuse, and full JSON export/import backup.
- **Offline & portable:** Service Worker separates browser auto-updates from manual installed-app updates. Download a single self-contained offline HTML file via Help (`?`) or `Ctrl+S` / `⌘S`.

## Add to Home Screen (PWA)

- **iPhone / iPad (Safari):** Open the live site, tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome):** Open the live site, tap **⋮** → **Install** or **Add to Home screen**, and follow the prompts.

## Limitations & Browser Notes

- Keeping your phone locked, switching apps to the background, or toggling the hardware silent switch may pause Web Audio chimes and Web Speech API voice cues. Use **Test sound** inside Help (`?`) before pouring hot water.
- Voice synthesis quality and availability depend on your device's installed system voices.

## Privacy & Analytics

- All recipes, preferences, and brew logs stay strictly on your device in local browser storage. Nothing is uploaded.
- Only when loaded online from the official public GitHub Pages entry (`https://peterkuo.github.io/coffee-brew/`), a single privacy-friendly page view count is sent to GoatCounter (`https://taione.goatcounter.com/count`) using a fixed path and title — never URL parameters, inputs, or brew logs. Local previews, tests, and the downloaded offline HTML do not send analytics.

## Development & Verification

```sh
node tools/icons.mjs            # Regenerate minimalist V60 icons (180/192/512 PNG)
node tools/prepare-preview.mjs  # Prepare preview version and rebuild offline.html
node --test tools/verify.mjs    # Run automated unit, offline, cache & locale tests
node tools/preview.mjs          # Start local preview server on http://127.0.0.1:4173
```

## Author & License

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Licensed under the [MIT License](LICENSE) (`© 2026 TaiOne`).
