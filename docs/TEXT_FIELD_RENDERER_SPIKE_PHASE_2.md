# TextField Filled renderer spike — phase 2

## Decision

**Outcome 2: one narrowly scoped corrective experiment before implementation.**
The current Filled prototype has a demonstrated long-label overlap at 160 CSS
pixels. Fix its vertical flow/label placement and verify long labels under
focused, empty and filled states at enlarged text and RTL. Keep the entire
label visible and accessible; do not silently truncate it. This blocker is
separate from the outlined notch, which remains deferred.

The remaining browser/AT/autofill gaps are **untested compatibility**, not
demonstrated failures. They must remain documented and checked before a broad
support claim. No production implementation or new public export is authorized
by this experiment.

## Environment and reproduction

Run `SPIKE_ENGINE=chromium node experiments/text-field/phase2.mjs` and repeat
with `firefox` or `webkit`. Node 24.22.1, React 19.2.8, Playwright 1.62.1;
macOS 14, Darwin 23.6.0 x86_64. Chromium 151.0.7922.34 and Firefox 153.0 ran
the matrix. Firefox and WebKit binaries were installed with the existing
Playwright version, without changing package dependencies. Playwright says its
WebKit build for macOS 14 is frozen; it is not Safari. WebKit launched
WebContent/Networking processes but the matrix did not complete after over a
minute in two runs and was interrupted; no WebKit behavior is claimed. No
system packages were modified.

The matrix reuses the phase 1 native input/label harness and tests Filled only;
it does not alter the previous Outlined experiment or its findings.

## Placeholder and native-value findings

For each of six types (`text`, `email`, `password`, `tel`, `url`,
`search`) and each placeholder candidate (`""`, `" "`, `"Example"`),
Chromium and Firefox matched the expected floating state in the exercised
empty/unfocused, focused, nonempty/focused, nonempty/blurred, programmatic
value and native reset cases. Both also tested whitespace *assignment*; HTML
input types may sanitize values, so classification uses the resulting DOM value
rather than the attempted assignment. Controlled edit/update/reset, disabled,
readOnly and defaultValue were additionally checked for the text/space case,
not as a full Cartesian matrix. No type was found to require exclusion.

Both engines exposed a native textbox named “Account”; their Playwright ARIA
snapshots report placeholder metadata even for an empty attribute. Metadata is
not proof of a screen-reader problem. Prefer an empty placeholder attribute
over a single-space sentinel as the provisional candidate, preserving a real
consumer placeholder unchanged. This result is not proof for WebKit or manual
AT. The experimental CSS makes a real placeholder transparent while the empty
unfocused label occupies the same position, and visible on focus. Filled values
natively suppress the placeholder. It is not supporting text or the accessible
name. The real-placeholder color/disabled/readOnly combinations still need
direct inspection.

The prototype stores no field-owned mirrored value; native selector state tracks
the DOM. One consumer-owned React test state handles controlled input, and the
consumer restores it on reset. `value` and `defaultValue` should remain
mutually exclusive. Permit a controlled `readOnly` input without a change
handler through a separate type branch, subject to implementation type tests.

## Filled geometry and focus

At 320px, the example long label occupies one 16px line; at 160px it measures
128×48px, beginning 2px below the container top, while the native input is
56px high with text padding beginning 20px below its top. Thus label and input
text regions intersect. The same measurements occurred for LTR and RTL in
Chromium and Firefox. This is a real limitation of the existing absolute-label
prototype, not merely a failure of Outlined. Long supporting text, changed
input direction, enlarged text, and actual browser zoom were not measured;
viewport width is not browser zoom.

The pinned AndroidX Filled renderer uses a 1dp rest / 2dp focused bottom
indicator, focused label `primary`, and error indicator `error`; source and
token conflicts are recorded in [SPEC.md](../src/components/text-field/SPEC.md).
The existing experiment adds an independent `:focus-visible` outline. The
indicator alone has not been shown to satisfy focus visibility on arbitrary
surfaces, particularly error focus; retain a separately contrast-tested focus
indicator candidate rather than relying on color alone.

Phase 1 calculated primary versus surface / surfaceContainerHighest in one
generated tonalSpot scheme (seed `#6750a4`, contrast 0) as 6.07 / 4.96 in
light, 11.36 / 8.97 in dark; error was 6.04 / 4.94 and 7.20 / 5.68. These are
role-pair calculations, not measurements of an actual ring or arbitrary adjacent
surface, and are not a conformance claim. Re-test the selected actual geometry,
focus/error/readOnly/disabled and both schemes before implementation.

Forced-colors emulation reported active in Chromium and Firefox: input, label,
and bottom border computed black, with a system-colored outline (Chromium
`rgba(5, 0, 73, 0.8)`; Firefox `rgb(51, 153, 255)`). This is computed-style
evidence for the exercised focused input only, not visual verification of every
state, error description, or a native OS high-contrast session. No
`forced-color-adjust: none` was added.

## Accessibility, editing, and hydration

The label uses `for/id`; `aria-describedby="help external"` preserves both
IDs in the harness. ARIA snapshots confirmed the name in Chromium and Firefox;
the computed accessible description, required, disabled/readOnly, and actual
AT announcements were not independently verified. Error state uses
`aria-invalid` and described error text in the existing harness, without a
live region. Preserve explicit consumer-owned input/support/error IDs; compose
and deduplicate consumer description IDs instead of overwriting them.

Both engines replaced a selection in `abcdef` with `X` to yield `aXef`,
then Backspace yielded `aef`; caret movement was observed. This does not
establish clipboard, undo/redo, real IME, or mobile keyboard behavior. The
browser-side React `renderToString` / `hydrateRoot` probe covered empty
controlled, nonempty controlled and uncontrolled defaultValue. In both
engines the pre-hydration edit remained in the DOM after hydration; subsequent
editing worked and no console hydration warnings were observed. This is not
Node SSR or Next.js RSC proof; controlled Next.js consumers still need their
own client boundary and a packed integration test.

## Actual autofill and manual protocol

The experimental [Chrome DevTools Autofill domain](https://chromedevtools.github.io/devtools-protocol/tot/Autofill/)
documents `Autofill.trigger` for address/card data. The installed Chromium
returned `Protocol error (Autofill.enable): 'Autofill.enable' wasn't found`
in the attempted CDP session (`node experiments/text-field/autofill.mjs`).
No actual browser autofill was demonstrated. Programmatic assignment and
Playwright `fill()` are not evidence of autofill; credential managers and
browser restoration were not exercised.

Manual verification before claiming those combinations:

1. In a real browser profile, save a synthetic contact/address and use native
   autofill on a form with stable `name`, `id` and appropriate
   `autocomplete`. Inspect label before/after focus and blur.
2. Repeat with saved username/email and current-password credentials and at
   least one password manager; verify label, visible value and native semantics.
3. Reload, navigate away/back, and test restored values before and after
   hydration. Repeat on Chromium, Firefox and actual Safari; record versions,
   OS and screen-reader observations. Do not log credentials.

## Proposed initial API and gates

Use a native single-line input with required visible `label` and unique
consumer-supplied `id`; support the six proposed types, controlled
`value/onChange` or uncontrolled `defaultValue`, real placeholder,
supporting/error text with explicit description IDs, `HTMLInputElement` ref,
and reviewed native input props. Root layout props and input props stay
separate. Keep explicit error presentation independent of native validity.
No `variant="outlined"`, icon, affix, multiline or action is exposed in the
initial implementation.

**Demonstrated blocker:** Filled long-label overlap. **Provisional decisions:**
empty placeholder, focus-ring translation, readOnly type branch and disabled
color compositing. **Untested:** WebKit/Safari, real autofill/restoration,
manual AT, clipboard/IME, complete forced-colors/zoom and Next.js packed
TextField hydration. Address the layout blocker in the one corrective
experiment, then reassess implementation with explicit compatibility limits;
do not silently remove the existing specification gates.
