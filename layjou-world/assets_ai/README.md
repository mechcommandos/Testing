# Optional art drop
Use only the supplied Layjou references and the project palette. The procedural Beach build has no dependency on external artwork.
| Deliverable | Prompt | Canvas and deposit |
|---|---|---|
| Keeper portrait | Paint Mélo, the sea-otter automaton from the approved GLB, greeting the visitor with a shell. Match the silhouette, lagoon suit and candy accents. Transparent background. | 1024 × 1024 RGBA PNG, assets_ai/inbox/melo.png |
| Logo | Draw an original rounded Layjou World title lockup using the supplied Layjou wordmark as brand reference. Use lagoon and candy with clear counters. | 2048 × 1024 transparent PNG, assets_ai/inbox/logo.png |
| Title screen | Paint the pastel shell workshop at the edge of a little lagoon, with room for a title in the upper third. No text. | 1920 × 1080 PNG, assets_ai/inbox/title.png |
| Splash | Frame the supplied Layjou robot and a shell against a warm porcelain background. Center the silhouette for mobile cropping. | 1440 × 2560 PNG, assets_ai/inbox/splash.png |
| App icons | Center the supplied Layjou face, turquoise antenna and a small shell on a solid lagoon background. Keep the face within the center 66 percent. No baked corner radius. | 1024 × 1024 opaque PNG, assets_ai/inbox/app-ios.png and assets_ai/inbox/app-android.png |
`node tools/assets/import-art.ts` validates the inbox dimensions, PNG structure and color format, and writes optimized sRGB PNGs to assets_ai/optimized. Supply non-interlaced 8-bit RGB (app icons) or RGBA (transparent art).

## Additional keeper portraits
Use the corresponding exported GLB as the silhouette reference. Deliver each as a 1024 × 1024 transparent RGBA PNG.

- **Sivelle**. A peach fox automaton in a sage suit sorting plum seeds into wooden drawers. Rounded pastel toon shading, clean contour, three-quarter portrait, transparent background. Deposit in assets_ai/inbox/sivelle.png.
- **Nuvin**. A cream hare automaton in lavender tracking a soft cloud with long ears raised. Rounded pastel toon shading, clean contour, three-quarter portrait, transparent background. Deposit in assets_ai/inbox/nuvin.png.
- **Orlune**. A plum owl automaton in mint, monocle glinting as it charts a constellation on a leaf. Rounded pastel toon shading, clean contour, three-quarter portrait, transparent background. Deposit in assets_ai/inbox/orlune.png.
- **Pibou**. A puffin automaton in coral overalls proudly presenting a freshly painted wheel. Rounded pastel toon shading, clean contour, three-quarter portrait, transparent background. Deposit in assets_ai/inbox/pibou.png.
