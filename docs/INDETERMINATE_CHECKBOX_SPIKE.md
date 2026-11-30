# Indeterminate Checkbox feasibility spike

## Executive summary

**Do not authorize production implementation yet.** Native mixed state and
ordinary controlled interaction are feasible in the Chromium experiment, but
the proposed synchronous synchronization fails when an ancestor cancels a
click and the consumer accepts the requested state. A React commit can precede
the browser's canceled-activation rollback, leaving the input inconsistent
with committed props. The design remains conditional, not proven generally.

Experimental files are isolated under `experiments/indeterminate-checkbox/`;
they are not package exports, production components, or added dependencies.
Run `node experiments/indeterminate-checkbox/run.mjs` and
`node experiments/indeterminate-checkbox/packaging.mjs` from the repository
root. Browser execution requires Playwright's installed binaries and permission
to launch them. Results below are from Chromium 151.0.7922.34, React 19 and
the repository's installed Playwright. Firefox and WebKit launch failed because
their binaries are absent; no browser installation was performed.

## Native matrix and accessibility

The experiment reads actual input properties, CSS selectors, `FormData`,
required validity and Playwright ARIA snapshots. The input has both wrapping
and explicit labels, producing stable accessible name `Wrap Explicit`.

| checked | indeterminate | :checked | :indeterminate | ARIA snapshot | submitted | required valid |
| --- | --- | --- | --- | --- | --- | --- |
| false | false | false | false | unchecked | no | no |
| true | false | true | false | checked | `on` | yes |
| false | true | false | true | mixed | no | no |
| true | true | false | true | mixed | `on` | yes |

In this Chromium version `:checked` is false in the last row despite the
`checked` property being true. Never use it to derive form submission or to
assume mixed implies unchecked. Disabled mixed produced an ARIA snapshot with
both `checked=mixed` and `disabled`. These are browser accessibility-tree
observations, not proof of any screen reader's spoken output.

## Synchronization and event observations

The harness attaches a callback ref, sets `indeterminate`, records a committed
state in a layout effect and restores that committed mixed value synchronously
after the change callback. It lets React restore controlled checkedness. With
either initial checked value and mixed=true, pointer click, Space, wrapping
label and explicit label each yielded one React change callback with the
opposite native checked value, `indeterminate=false`, React event type
`change`, and native event type `click`. If the consumer performed no update,
the final properties matched both controlled props without a render.

Effect-only synchronization failed this rejection case: checked was restored
but native mixed remained false because no render/effect occurred. With ordinary
batched accepted changes, event restoration preceded the subsequent layout
effect; with `flushSync`, the new layout effect preceded event restoration.
Clear-mixed, retain-mixed, and mixed-only accepted updates reached their expected
final DOM values in both modes when activation was not canceled. These results
support a committed-value ref plus event repair and commit-time reassertion for
those cases only; they do not establish a complete algorithm.

### Canceled activation: blocking counterexample

For an initially unchecked mixed input, an ancestor's capture or bubble
`preventDefault` still allowed React's change callback to run once. On rejected
updates, final DOM returned to unchecked/mixed. When the callback accepted the
new checked=true, mixed=false state, the log showed that state committed in a
layout effect, but after the canceled browser activation the DOM was again
checked=false, indeterminate=true. This happened with both batched and
`flushSync` updates. Thus the accessible/visual DOM can disagree with committed
consumer state. Event-time repair plus layout effect is **not sufficient**;
no proposed workaround or unrestricted timer is authorized by this spike.
Research and independently test cancellation-aware handling before shipping.

## Reset, refs and hydration limits

The reset experiment set the native `checked` property to true on an initially
unchecked/mixed input before calling `form.reset()` or clicking a reset button;
both restored unchecked and retained mixed. This does not prove controlled
reset behavior after a changed default, externally associated
forms, or a no-render controlled reset. Parents must own controlled reset;
those cases need further tests before a listener or stronger contract is chosen.

With Strict Mode, the experimental composed ref observed attach/cleanup replay.
The consumer object pointed to the actual input; replacing it with a callback
cleared the object and invoked the callback's React 19 cleanup on unmount. This
limited test does not prove every callback-ref replacement, no-cleanup callback,
or remount case. Event identity beyond logging the original event types,
delayed hydration, pre-hydration activation, and JavaScript-disabled screenshots
were not experimentally verified.

In a browser-hosted React `renderToString`/`hydrateRoot` probe, mixed=true and
checked=false serialized without a mixed attribute. Before hydration the DOM
and ARIA snapshot were unchecked; after hydration both showed native mixed.
This verifies the basic React hydration sequence in Chromium, not Next.js server
prerender or interaction before hydration. Prefer deriving the visual from
native `:indeterminate` after synchronization, so server HTML uses the
checked/unchecked fallback rather than a misleading data-driven dash. No
`aria-checked` override is justified for an unsynchronized native input.

## Material geometry

Retain the [pinned specification](../src/components/selection-controls/INDETERMINATE_CHECKBOX_SPEC.md)
and AndroidX revision `90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04`, token
version `41.1.19`. The provisional flag-on 18dp mixed centerline runs from
(4.5, 9) to (13.5, 9), 2dp square caps; its 9dp centerline paints 11dp end
to end. Enabled uses primary/onPrimary; disabled uses onSurface at 0.38 and
surface. The flag is default-off and the legacy 20dp branch is different. No
production CSS or geometry was changed. See the [pinned AndroidX source](https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Checkbox.kt).

## Packaging and Next.js

An isolated tsup 8.5.1 unbundled ESM probe, with React externalized, emitted a
leading `"use client";` and was 439 raw bytes. It imports `react` and
`react/jsx-runtime` and uses `useRef`/`useLayoutEffect`. This tiny effect-only
probe is **not** the tested synchronization harness or a production component;
439 bytes is not a transitive bundle measurement or an approved budget. There
were no emitted shared chunks in this simple unbundled probe. The actual
experimental package subpath, declarations, tree-shaking, server import graph
and packed Next.js consumer of this new entry were **not tested**. No changes
were made to production exports, directive checks, or bundle budgets. The normal
release fixture tests the existing package only and cannot close this gate.

Future packaging work needs a temporary packed artifact with an explicit
`components/indeterminate-checkbox` export and declarations; verify its entry
directive and Next.js server/client graph without adding a global banner. Add
an explicit allowlist-based boundary audit rather than weakening unrelated
entries' checks. Measure transitive output as well as the entry itself.

## Manual assistive-technology protocol (not performed)

1. On Windows use NVDA with Firefox and Chromium; on macOS use VoiceOver with
   Safari. Record OS, browser and screen-reader versions.
2. Render a labelled checkbox and inspect unchecked, checked, mixed with each
   checked property, and disabled mixed. Confirm its name remains stable and
   that mixed and disabled are announced correctly.
3. Focus with Tab, activate with Space, and confirm accepted and rejected state
   changes announce the actual final state. Repeat label activation and focus
   indication. Include canceled activation after the blocker is fixed.
4. Record exact announcements, discrepancies and unsupported combinations;
   do not equate ARIA snapshots or axe success with a manual AT pass.

## Remaining gates

- Resolve and test the canceled-activation/accepted-update divergence.
- Test Firefox, WebKit, actual hydration and pre-hydration interaction.
- Expand consumer ref testing to no-cleanup callbacks, replacement and remount.
- Test changed/default checked reset, controlled and external-form reset.
- Build and consume the experimental packed entry in Next.js with declarations;
  inspect client boundary, root isolation and transitive bundle cost.
- Complete manual NVDA and VoiceOver review and focus/forced-color assessment.

The [HTML input standard](https://html.spec.whatwg.org/multipage/input.html#checkbox-state-(type=checkbox)),
[React ref documentation](https://react.dev/reference/react-dom/components/common#ref-callback),
and [React client-boundary documentation](https://react.dev/reference/rsc/use-client)
remain primary web/React references. Observed behavior is limited to the exact
experiment and versions above.
