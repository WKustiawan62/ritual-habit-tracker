# Ritual Design System

## Source

The visual direction comes from the user's Google Stitch project, **Minimalist UI/UX Design System**, retrieved through the Stitch MCP API on November 29, 2026.

Stitch screen IDs:

- Hari Ini — `84a28a0b94e841b7b3c6e7d3c4d270ed`
- Kelola Kebiasaan — `ab8d4bee4fe04f3c872e3fd20f5119d1`
- Statistik & Heatmap — `a7f1551b99894ff3a6760a88b5a87e46`
- Data & Pengaturan — `2c499a36cf5e47ae99b16ee7d1b75c8f`

## Design Tokens

| Token                    | Value     |
| ------------------------ | --------- |
| Primary                  | `#14422d` |
| Primary container        | `#2d5a43` |
| Primary fixed            | `#bceecf` |
| Warm surface             | `#fbf8fc` |
| Surface container lowest | `#ffffff` |
| Surface container low    | `#f6f2f7` |
| On surface               | `#1b1b1e` |
| On surface variant       | `#414943` |
| Secondary                | `#545f73` |
| Tertiary container       | `#932f0d` |
| Dark background          | `#111412` |
| Dark on surface          | `#f1f3f0` |

The Stitch type scale uses Geist with 24/32 mobile headlines, 28/36 desktop headlines, 16/24 body text, and 12/16 labels. The application keeps those metrics and uses a local system-font fallback so it never requests Google Fonts at runtime.

## Screen Mapping

| Route        | Stitch screen       | Implementation                                                                   |
| ------------ | ------------------- | -------------------------------------------------------------------------------- |
| `#/today`    | Hari Ini            | Daily progress, week strip, due habits, touch-friendly completion controls       |
| `#/habits`   | Kelola Kebiasaan    | Active/archive filters, add/edit sheet, archive confirmation and undo            |
| `#/stats`    | Statistik & Heatmap | Domain-derived streaks, 7/30-day rates, 90-day SVG heatmap, weekday distribution |
| `#/settings` | Data & Pengaturan   | Storage status, theme, JSON export/import, install help, app information         |

## Offline Adaptation

Stitch's exported HTML references remote fonts, Material Symbols, Tailwind CDN, and remote photography. Those references are intentionally not shipped. Ritual uses locally bundled SVG icons, compiled Tailwind CSS, IndexedDB, and no required remote assets. Decorative photography is replaced by typography, color, and simple local SVG shapes.

## Accessibility Rules

- Minimum interactive target: 44 by 44 CSS pixels.
- Visible keyboard focus on every control.
- Native dialog focus trapping and Escape handling for sheets and confirmations.
- Completion buttons expose `aria-pressed` and descriptive labels.
- Progress, errors, undo, and PWA updates use polite live regions.
- Color is never the only completion signal; check icons and text are also present.
