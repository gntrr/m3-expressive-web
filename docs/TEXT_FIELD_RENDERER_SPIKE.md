# TextField renderer feasibility spike

## Decision and scope

The native-value CSS approach is promising in Chromium, but neither renderer is
production-ready from this experiment alone. Filled is the first candidate:
finish its visual, accessibility, autofill, and browser gates independently.
Outlined must remain deferred: this prototype's long label overlaps the input
region and its transparent legend gap has not been pixel-verified across
backgrounds or engines. No production TextField is authorized by this report.

Reproduce with `node experiments/text-field/run.mjs`. The isolated harness
uses React 19.2.8, Playwright 1.62.1, esbuild and Chromium 151.0.7922.34 on
macOS; Firefox and WebKit launch reported missing executables and were not
installed. The experiment is not a production component, token implementation,
or full accessibility audit. Source baseline is AndroidX revision
`90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04`, generated tokens 41.1.19.

## DOM, CSS and native behavior

The candidate has one native input, explicit `id` and associated visible
`label`, neutral container, supporting/error text, and a decorative
`aria-hidden` fieldset/legend for the outlined candidate. The input's
`aria-describedby="help external"` retains both sources. The sample does
not implement a general ID merge API; consumer-supplied unique input and
description IDs remain the conservative contract.

A real placeholder, or a one-space sentinel if absent, enables
`:placeholder-shown`; sibling selectors float the label on native focus or
when the input is not placeholder-shown. No runtime value mirror, measurement
or imperative synchronization controls the label. Chromium accessibility
snapshot named the textbox “Account” and showed the sentinel as a placeholder;
thus it is *not* invisible to the accessibility tree. It did not duplicate
the name, but screen-reader announcement is unverified. A non-sentinel fallback
or an always-floating label remains an option if AT testing finds confusion.

In Chromium, `text`, `email`, `password`, `tel`, `url`, and `search`
all moved from expanded 16px label when empty/unfocused to 12px when focused or
nonempty. Disabled and readOnly empty/nonempty, actual placeholder,
whitespace-only text, uncontrolled `defaultValue`, controlled React
updates, script-assigned value, and native/consumer-controlled reset followed
the DOM value in the exercised cases. Whitespace was not trimmed. An external
form association is included in the reproduction. These observations do not
establish browser-wide support or behavior for other input types.

The React harness forwards the original change event; its state belongs to the
test consumer, not the candidate field. Controlled reset requires consumer
state updates; uncontrolled reset uses native form behavior. Prevent supplying
`value` and `defaultValue` simultaneously. Consider a distinct controlled
readOnly type branch without `onChange`; this is a type-design recommendation,
not tested production code.

Selection replacement yielded `aXef` from `abcdef`; Backspace, arrow
movement, and one undo worked. Composition events were synthetic only. Clipboard
paste/cut, redo, OS IME, and mobile keyboards were not verified; no claim is made
about them. No autocomplete disabling was added.

## Autofill, SSR and hydration limits

Assigning `input.value` and Playwright `fill()` are not browser autofill.
Actual browser autofill, session/form restoration and password managers were
not tested. Before implementation, use a saved browser profile to fill a real
named email/password form, test prefilled state before and after reload and
hydration, inspect the floating label, and repeat on Chromium, Firefox, WebKit
and representative password managers. Record browser/OS versions and do not
disable autocomplete to pass.

The browser-side React `renderToString` probe rendered an uncontrolled
nonempty value with the associated label before hydration. A simulated
pre-hydration edit survived hydration in that case, no console hydration
warning appeared, and subsequent editing worked. This is **not** a Node SSR,
Next.js RSC, empty controlled SSR, or comprehensive hydration proof. The
experiment uses no internal field hooks/client directive; the harness uses
React state in its test consumer. Interactive Next.js controlled usage still
needs a consumer client boundary. Complete all remaining SSR/hydration cases
before shipping.

## Filled and outlined visual findings

Filled uses an experimental 56px minimum box, 16px inline padding, top-only
extra-small corner, 1px bottom indicator and 2px focused indicator; supporting
text has 4px top spacing. Values mirror pinned source intent, but the fixture's
font metrics and sample colors are not a production implementation. Disabled,
error, long-label, contrast and keyboard styling are not fully verified.

Outlined uses an intrinsically sized hidden legend to interrupt a transparent
fieldset border without painting an assumed background. A short “Account”
label yielded a roughly 51px legend, versus 0px when not floated. In a 160px
container the long label measured 128×48px and its legend 134×48px; their
vertical positions overlap the 56px control. RTL geometry was measured, but
that symmetric long-label result does not prove correct RTL positioning.
Nonuniform, gradient, nested and alternate Material surfaces were not visually
inspected, actual browser zoom was not tested, and no segmented-border
alternative was implemented. The fieldset remains an experimental decorative
element; verify the *whole* accessibility tree and real assistive technologies
before accepting it.

The prototype also colors the outline primary for any nonempty value and uses a
1px outline even while focused; neither is the approved production state
mapping. Fix and retest rather than copying this CSS. The public AndroidX
`OutlinedTextFieldDefaults.FocusedBorderThickness` is **2dp**, whereas
`OutlinedTextFieldTokens.FocusOutlineWidth` is **3dp**. Use 2 CSS reference
pixels as a **translated public-renderer default**, retaining the generated
3dp discrepancy as **provisional provenance**; neither settles a web focus ring.

## Focus, color and accessibility evidence

The fixture includes a separate `:focus-visible` outline and a forced-colors
rule; this does not establish their visibility in every state or surface.
For one generated tonalSpot scheme (seed `#6750a4`, contrast 0), calculated
WCAG contrast of primary against surface / surfaceContainerHighest was
6.07 / 4.96 in light and 11.36 / 8.97 in dark; error was 6.04 / 4.94 and
7.20 / 5.68 respectively. These are role-pair calculations, not measurements
of the fixture's sample colors, its focus indicator, arbitrary backgrounds, or
forced-colors rendering. No WCAG conformance is claimed.

Chromium ARIA snapshots expose one textbox named by the real label and show
`invalid` for the explicit error case; the description attributes were
inspected, but computed description, disabled/readOnly AT output, whole-tree
fieldset exclusion and manual NVDA/VoiceOver remain unverified. No automatic
live announcement is provided. Native validity versus Material error, pointer
versus keyboard focus, forced-color visual output, actual zoom/reflow, and
long supporting content still need explicit tests.

## Remaining gates and order

1. Continue Filled-only prototype: long-label layout, all requested native
   editing, real autofill, form/constraint cases, focus/forced-colors contrast,
   accessible descriptions and full SSR matrix. Exercise Firefox/WebKit and
   manual AT before declaring it implementation-ready.
2. Independently investigate an intrinsic transparent notch that handles long
   labels, different backgrounds, zoom and RTL; compare segmented borders if
   legend geometry cannot meet those requirements. Do not block Filled solely
   on this, but do not expose Outlined before its own gate passes.
3. Verify in the packed Next.js consumer after a production implementation is
   separately authorized. Do not add runtime measurement or a client boundary
   without evidence and review.
