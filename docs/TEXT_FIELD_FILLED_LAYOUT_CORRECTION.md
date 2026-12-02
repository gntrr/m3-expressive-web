# Filled TextField layout correction spike

## Decision and scope

Recommend proceeding to a separately authorized **experimental v0 Filled**
implementation using an intrinsic label/input layout, subject to the
compatibility gates below. The demonstrated nonempty 160px overlap is resolved
in this prototype in Chromium and Firefox. This is not production code and does
not change the deferred Outlined decision. Reproduce with
`node experiments/text-field/phase3.mjs`; the original phase 1/2 files remain
unchanged.

## Root cause and provenance

Pinned AndroidX revision `90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04`,
generated tokens 41.1.19, specifies a **minimum**, not fixed, 56dp height.
AndroidX measures content. The original web prototype had a 56px minimum input
with 20px fixed top padding, but an absolutely positioned label did not
contribute to parent sizing. At 160px the container measured 160×57px; the
three-line label occupied x=24, y=10, 128×48px (bottom 58); the input occupied
x=8, y=8, 160×56px and its padded editable area began at y=28. Thus the label
crossed the editable area. Measurements are CSS reference pixels, not a claim
about actual font glyph bounds.

## Candidates and measurements

Candidate A uses CSS Grid, an in-flow real label and an independent input row.
Candidate B uses reversed column flex with the same in-flow content. Both
preserved the measured nonempty label/input separation in the exercised width
matrix; flex was not materially simpler for explicit row positioning, so Grid
is the implementation candidate. Both currently place the input first in DOM
but label first visually; the native `for/id` association remains intact, yet
this ordering needs accessibility review rather than being treated as ideal.
Both are **translated/web-decision** geometry, not exact Compose measurement
parity. They use `overflow-wrap: anywhere`, no fixed label-height cap, JS
measurement, observer, component state or client directive.

At normal font size, a short nonempty 320px field measured 56px high in both
engines. For the original 160px long nonempty case, Grid measured about 81px
high with three 16px label lines; the label bottom and input-row top both
measured y≈60px, eliminating the original overlap. At 120px, short labels
remained 56px, long and unbroken examples grew to ≈97px, and the translated
example to ≈113px. Widths 320, 240, 200, 160 and 120px, four label strings,
and LTR/RTL were measured for both candidates with a nonempty value. No
measured nonempty label crossed the input-row top. A long supporting string
wrapped below the control at 160px.

For an empty 160px long label, Grid measured 129px unfocused and ≈82px after
focus. The resting label intentionally overlaps the otherwise empty input row;
the placeholder is visually suppressed until focus, and clicking the label
focused the native input. **The ≈47px layout shift is a real trade-off**, not
an AndroidX token or a zero-shift claim. Implementers should assess it in a
form before stabilizing the design. At 200% root or component text sizing,
the same nonempty example grew to ≈249px, with six 32px label lines followed
by a 48px input row. This was font-size enlargement, not actual browser zoom;
viewport width is likewise not browser zoom. No clipping was observed in the
measured rectangles, but actual zoom and extreme scripts remain untested.

## Interaction and accessibility observations

Chromium 151.0.7922.34 and Firefox 153.0 were tested using Playwright 1.62.1 and
React 19.2.8 on macOS 14. A click on the real label focused the input; typing,
native FormData, uncontrolled reset and a controlled consumer update worked.
Empty/nonempty disabled and readOnly geometry and an error case were sampled.
Shift+Tab from the reset button reached the input with a computed solid focus
outline in both engines. In forced-colors emulation the focused outline remained
solid with a system color. The browser snapshot showed one textbox named
“Account”; this is not manual screen-reader verification or a full computed
description audit. RTL layout and an LTR input inside an RTL field were sampled.
Native selection/caret and long error text were not independently measured in
this phase. Existing phase 2 tests cover a representative selection replacement,
not every interaction.

## Remaining limitations and release gates

- **Not blockers for starting experimental v0 work:** real autofill and
  restoration, manual screen-reader/OS IME, WebKit/actual Safari, and the
  TextField-specific packed Next.js fixture remain unverified. Retain them as
  explicit test tasks; they block broad compatibility and release claims, not
  initial experimental implementation. No Safari parity is inferred.
- **Before shipping:** verify the actual focus ring and contrast in light/dark,
  error and forced colors; complete native description and disabled/readOnly
  semantics, long error/reflow, browser zoom, autofill and hydration matrices.
  Verify the empty-label movement and DOM/visual order with assistive
  technology and product layout; keep the possibility of revising this
  provisional web translation.
- This spike sampled a real placeholder but did not exhaustively verify every
  empty/disabled/RTL/long-label combination or the entire browser accessibility
  tree. Do not present the test sample as full conformance.
