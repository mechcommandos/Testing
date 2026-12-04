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

## Layjou Buzz · character and environment studies

Use the approved game GLBs and the World palette. Submit 3072 × 2048 sRGB PNGs to the following paths. The importer accepts these sheets. Keep the six playable World skins linked to their existing models and icons.

| File under assets_ai/inbox | Prompt |
|---|---|
| buzz-bulbine.png | Draw Bulbine from alien_bulbine.glb on a neutral sheet. Top row: matched front, profile and back views. Bottom row: curious, delighted, quietly concentrating. Use Sivelle’s shipped robot face, heart and joints, with Bulbine’s mint mushroom cap and butter spots. Keep all six cells at a consistent scale. |
| buzz-tournelle.png | Draw Tournelle from alien_tournelle.glb. Show front, profile and back above three expressions: welcome, concentration and joy. Preserve Pibou’s rounded World visor, turquoise heart and golden joints; add the paired orbit antennae. Use a neutral background. |
| buzz-miralou.png | Draw Miralou from alien_miralou.glb. Show front, profile and back above three expressions: shy smile, curiosity and delight. Preserve Orlune’s eye shapes and porcelain shell. Keep the three blunt lavender and foam facets readable against a neutral background. |
| buzz-cristallis.png | Paint three views of the same gentle crystal gallery: arrival through the stone arch, overhead path from the daylight well to the mirrors, and the illuminated leaf herbarium. Below show dawn, afternoon and night lighting. Use lavender, plum, foam, aqua, sky and ink. Keep the floor and moon and leaf targets readable at child height. |

## Final Buzz art

Every filename below is a PNG under `assets_ai/inbox/`. Use the exported GLBs, palette and owner-supplied Layjou identity as the visual references. Each concept is a 3072 × 2048 sheet with six equal cells. The first row shows three views and the second row shows the three expressions or lighting moods named in the prompt. Run `node tools/assets/import-art.ts` to validate and optimize supplied artwork. The asset build imports a supplied final logo or title card before recording its hash. Keep the two Android layers separate.

| File | Ready-to-use prompt |
|---|---|
| buzz-pastelia.png | Paint the same moon meadow seen from the ship ramp, overhead and from the mushroom garden. Below, show dew at dawn, an open cap at noon and gentle light under its gills at night. Use mint, sage, lavender, cream, butter and rose. |
| buzz-aquarion.png | Paint a wobbly jelly ocean viewed from its shore, below a bell and above a floating garden. Below, show calm, softly rippling and bubbling water. Paint ribbon kelp and pearl clusters in lagoon, aqua, ocean, foam, peach and coral. |
| buzz-nebuleuse.png | Show a cloud island from the landing strip, the viewpoint and above the windsocks. Below, paint still air, rising breeze and a quiet dusk. Keep folding sails, soft pink cloud masses and sky gaps legible. |
| buzz-ferraille.png | Paint the recycled workshop quarter from its arch, from the communal sprinkler and from above. Below, light the same place at morning, noon and sunset. Show round spools, washer flowers and crank handles in the approved wood and mint palette. |
| buzz-playora.png | Show the cosmic park from the entrance, from a gondola and overhead. Keep all six attractions easy to identify. Below, show its resting winter state, the first ride reopening and the gentle inaugural parade. |
| buzz-ondelie.png | Use alien_ondelie.glb. Show the World robot with a jelly-bell cap from front, side and back. Below, draw patient attention, bubble-blowing curiosity and delight. Preserve the face and the original limb pivots. |
| buzz-velune.png | Use alien_velune.glb. Show three views of the folding sail ears and original Nuvin body. Below, show quiet concentration, surprise at a breeze and joy while gliding. |
| buzz-rivelo.png | Use alien_rivelo.glb. Draw the stacked spool headpiece from front, side and back. Draw thoughtful, encouraging and delighted expressions below. Keep the existing World visor clear. |
| buzz-pomplin.png | Use alien_pomplin.glb. Draw three views of the pair of round parade pompons. Below, show a welcoming smile, concentration at a bend and joy at the finish. |
| buzz-cleodie.png | Use alien_cleodie.glb. Draw three views of the bell-shaped cap and original Orlune body. Below, draw listening, counting a rest and conducting the final note. |

| File | Canvas and format | Ready-to-use prompt |
|---|---|---|
| buzz-logo.png | 1024 × 512 RGBA | Design an original Layjou Buzz wordmark from the supplied Layjou lettering. Add a readable rounded Buzz and a small seed orbit. Keep the alpha background clear and the silhouette legible at 128 px. |
| buzz-title.png | 1280 × 720 RGB | Paint Layjou waving beside the repaired Nuage-Fusée on Pastelia with Bulbine under a lit mushroom. Follow the shipped models and place the approved Layjou Buzz wordmark in the upper left clear of the characters. |
| buzz-ios.png | 1024 × 1024 RGB | Center the official robot visor, heart and pink antenna over a sky-blue space gradient, with a tiny planet in the corner. Render edge to edge, without lettering or a baked corner radius. |
| buzz-android-fg.png | 432 × 432 RGBA | Isolate the same friendly robot face and antenna on transparency in the central 264 × 264 safe area. Keep highlights and silhouette visible under circular and squircle masks. |
| buzz-android-bg.png | 432 × 432 RGB | Create an opaque sky-blue to lavender field with distant tiny stars around the perimeter and an open center behind the robot. Extend color to all edges. |
| buzz-store-portrait.png | 1080 × 1920 RGB | Starting from an actual portrait capture of the integrated game, frame the meeting with Ondélie. Retain the real touch controls, player skin and gameplay geometry. Use palette-matched margins only if needed. |
| buzz-store-landscape.png | 1920 × 1080 RGB | Starting from an actual landscape capture, frame the restored Playora park with the wheel and carousel visible. Preserve the original gameplay and HUD. Use a short approved caption in the sky area if supplied. |

## Additional keeper portraits
Use the corresponding exported GLB as the silhouette reference. Deliver each as a 1024 × 1024 transparent RGBA PNG.

- **Sivelle**. A peach fox automaton in a sage suit sorting plum seeds into wooden drawers. Rounded pastel toon shading, clean contour, three-quarter portrait, transparent background. Deposit in assets_ai/inbox/sivelle.png.
- **Nuvin**. A cream hare automaton in lavender tracking a soft cloud with long ears raised. Rounded pastel toon shading, clean contour, three-quarter portrait, transparent background. Deposit in assets_ai/inbox/nuvin.png.
- **Orlune**. A plum owl automaton in mint, monocle glinting as it charts a constellation on a leaf. Rounded pastel toon shading, clean contour, three-quarter portrait, transparent background. Deposit in assets_ai/inbox/orlune.png.
- **Pibou**. A puffin automaton in coral overalls proudly presenting a freshly painted wheel. Rounded pastel toon shading, clean contour, three-quarter portrait, transparent background. Deposit in assets_ai/inbox/pibou.png.
