# M3 Expressive Web

An experimental, private React 19 library that translates Material 3 and
Material 3 Expressive foundations to native web components. It is ESM-only,
uses Bun for development, and is designed to render under React SSR and Next.js
without a package-level client boundary.

## Install and style setup

The package is private today. A future consumer will install it with its React
19 peers, then opt into the emitted stylesheet:

```tsx
import { Button, Card } from 'm3-expressive-web';
import 'm3-expressive-web/styles.css';
```

Components consume semantic foundation custom properties; the library does not
ship a default brand theme. Generate an explicit color scheme separately:

```ts
import { toMaterialColorCss } from 'm3-expressive-web/foundation/color';
import { createMaterialColorScheme } from 'm3-expressive-web/foundation/color/generator';

const scheme = createMaterialColorScheme({
  seed: '#6750A4',
  variant: 'expressive',
  contrastLevel: 0,
  mode: 'light',
});
const css = toMaterialColorCss(scheme);
```

`foundation/color/generator` is the only MCU-backed entry. Root, component,
and lightweight foundation imports do not load Material Color Utilities.

## Public modules

Use the root export or narrow ESM subpaths:

- `components/button`: `Button`
- `components/icon-button`: `IconButton`, controlled `ToggleIconButton`
- `components/radio`: controlled native `Radio`
- `components/switch`: controlled checkbox-backed `Switch`
- `components/fab`: `Fab`, `ExtendedFab`
- `components/card`: `Card`, `CardAction`, `CardLink`
- `components/checkbox`: controlled binary `Checkbox` (mixed state deferred)
- `components/chip`: Assist, Suggestion, Filter, and Input chips
- `components/segmented-button`: native single-select radio and multi-select
  checkbox groups
- `foundation`: Color contracts, Typography, Shape, Elevation, Motion, State,
  and Adaptive Layout data

Each component has a colocated `SPEC.md` describing Material provenance,
semantics, accessibility, and web translations. See
[the stability policy](docs/API_STABILITY.md) and
[the provenance inventory](docs/material-provenance.json) before relying on a
provisional Expressive behavior.

## SSR and accessibility

All library components render native HTML and are SSR-safe. Place consumer
event handlers and controlled state in a consumer client boundary when using
Next.js. Importing this package never adds `'use client'`.

The permanent App Router integration fixture at `fixtures/next-app` installs
the tarball created by `bun pm pack`; it does not import library source. Its
Server Component imports ordinary primitives, while its explicit Client
Component owns Checkbox, Radio, Switch, ToggleIconButton, FilterChip, segmented-button, and InputChip
state. Run `bun run test:next-fixture` after `bun run build` to production-build
and browser-smoke that consumer.

Use visible labels for text controls. Icon-only `IconButton`, toggle, and
icon-only FAB usages require `aria-label` or `aria-labelledby`; `title` is not
an accessible-name substitute. The package does not add default focus, hover,
or responsive behavior outside each component contract.

`Radio` uses a real 40px input target and supports wrapping or `htmlFor` labels.
The consumer controls all same-name members and must update React state on form
reset; a native reset alone does not update controlled state. A label or parent
layout can provide a larger non-overlapping touch target. `className` and
`style` are forwarded to the input, not its visual wrapper.

`Switch` likewise uses native labels and form behavior; its 60×40px target
reserves space for its thumb-centered feedback. A label can enlarge the touch
target, and the consumer owns controlled state and form resets.

`Checkbox` is binary only. Its 40×40px native target supports labels and form
participation; consumers own controlled state and resets. Mixed/indeterminate
state is not supported. `className` and `style` apply to the native input.

Selection Controls closeout: Radio, Switch, and binary Checkbox are implemented;
an IndeterminateCheckbox remains deferred and no production mixed-state API is
authorized. The [phase 2 spike](docs/INDETERMINATE_CHECKBOX_SPIKE_PHASE_2.md)
reproduced a controlled-input mismatch on Chromium 151 / React 19.2.8 when a
consumer accepts an update but cancels the corresponding native click. It also
affects raw React inputs and both segmented-button groups in that experiment;
other browsers were not verified. Reject a change by retaining controlled props,
and do not accept an update while canceling that activation. Controlled form
resets require consumer state updates. This guidance is not a universal fix for
all cancellation cases.

## Development

```sh
bun install
bun run typecheck
bun run build
bun run test:unit
bun run test:stories
bun run build-storybook
bun run test:package
bun run check:bundle-size
bun run test:next-fixture
bun run verify:release
```

`verify:release` runs the deterministic release gates against the built and
packed package, including the Next.js fixture. It requires Playwright Chromium
for Storybook and fixture browser checks. CI runs the same named gates on pull
requests. Chromium is the only browser currently automated; Firefox/WebKit and
visual regression remain planned work. See
[the v0 architecture audit](docs/V0_ARCHITECTURE_AUDIT.md).
