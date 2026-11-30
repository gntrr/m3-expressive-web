# Indeterminate Checkbox feasibility spike — phase 2

## Decision and scope

**Defer production IndeterminateCheckbox.** The mismatch is not unique to
mixed state or this library: a raw controlled React checkbox, radio and
checkbox-backed switch reproduce it. The same representative case also occurs
in the existing Checkbox, Radio, Switch and both segmented groups. A one-shot
task can repair a sampled final state, but does not preserve cancellation and
has an observable intermediate mismatch and unresolved races. No production
component, CSS, dependency or export was changed. Do not proceed to a packed
experimental subpath under the phase's explicit scope gate.

The executable isolated experiment is
[`phase2-run.mjs`](../experiments/indeterminate-checkbox/phase2-run.mjs), with
[`phase2-harness.jsx`](../experiments/indeterminate-checkbox/phase2-harness.jsx).
Run `node experiments/indeterminate-checkbox/phase2-run.mjs`; its JSON records
the complete sampled matrix and event logs. Results are Chromium 151.0.7922.34
and installed React / React DOM **19.2.8**, development build. Browser/React
versions and the exact event origin matter. Browser startup needs Playwright
and permission to launch its existing binary.

## Root cause and sources

HTML's [input activation algorithm](https://html.spec.whatwg.org/multipage/input.html#checkbox-state-(type=checkbox))
specifies checkbox legacy pre-activation: toggle checkedness and clear
indeterminate before dispatch. If click is canceled, legacy canceled activation
restores the previous properties. The [DOM event dispatch algorithm](https://dom.spec.whatwg.org/#concept-event-dispatch)
determines propagation and cancellation. This rollback is standards-defined,
not a browser bug. Successful checkbox activation emits native input then change;
canceled activation does not emit those success events.

The [React 19.2.8 ChangeEventPlugin](https://github.com/facebook/react/blob/v19.2.8/packages/react-dom-bindings/src/events/plugins/ChangeEventPlugin.js)
uses click/value tracking for checkbox and radio and queues controlled-state
restoration. The installed `node_modules/react-dom/cjs/react-dom-client.development.js`
contains `getTargetInstForClickEvent`, `createAndAccumulateChangeEvent` and
`updateInput`; inspect the [19.2.8 batching code](https://github.com/facebook/react/blob/v19.2.8/packages/react-dom-bindings/src/events/ReactDOMUpdateBatching.js)
and [input restoration](https://github.com/facebook/react/blob/v19.2.8/packages/react-dom-bindings/src/client/ReactDOMInput.js)
for the corresponding implementation. These are evidence, not public APIs to
depend upon. A batched update or `flushSync` can commit checked=true while the
click is still being processed; the browser can subsequently roll back to the
old native state. A layout effect therefore has no general post-rollback guarantee.

The [HTML event-loop and microtask rules](https://html.spec.whatwg.org/multipage/webappapis.html#perform-a-microtask-checkpoint)
do not guarantee that a microtask queued inside a listener runs after an entire
user-agent event dispatch. The measurements below demonstrate why that matters.

## Raw React and existing-control comparison

The baseline covers ordinary/capture-canceled/bubble-canceled pointer clicks,
accept/reject callbacks and batched/`flushSync` updates. Initially the target is
unchecked. With no cancellation, accepted state is checked and rejection remains
unchecked. With capture or bubble cancellation and acceptance, one callback
occurs, consumer state commits true, but native checked ends false; form data and
ARIA reflect native false. Rejection ends false. This was observed for:

| Raw React | Existing library |
| --- | --- |
| checkbox | Checkbox |
| radio | Radio and SingleSelectSegmentedButtonGroup |
| checkbox with `role=switch` | Switch |
| mixed experimental checkbox | MultiSelectSegmentedButtonGroup uses a native checkbox |

The radio-group probe targeted the first initially unchecked option; form data
remained `b` despite the committed selection `a`. The multi-select input was
likewise unchecked and absent from form data despite a committed selected value.
This is a **representative inherited React/platform interaction**, not evidence
of a separate library-specific cause, nor a complete audit of all usages. The
experiment bundles actual library sources without production CSS; it does not
establish their pixel-level visuals. Nested-label setup for segmented probes is
experimental and does not represent recommended consumer markup.

## Event timeline and trusted versus scripted activation

For trusted pointer click, bubble cancellation and accepted batched update, a
representative log shows: pre-activation checked=true/mixed=false; React and
native capture; a capture-queued microtask; target and bubble; React synthetic
change with `nativeEvent.type=click`, `isTrusted=true`, `defaultPrevented=true`;
consumer update; mixed event repair; layout effect committing true/false; then
the next animation frame observes DOM false/true despite committed true. Capture
cancellation and `flushSync` reproduce the mismatch. No native input/change
events appeared in the canceled cases. `requestAnimationFrame` ordering is an
observation, not a fixed post-dispatch guarantee.

Playwright pointer and Space produce trusted click events in this run.
`element.click()` and `dispatchEvent(new MouseEvent('click', ...))` are
untrusted. With cancellation on the ancestor, clicking wrapping/explicit label
text was canceled before label activation and produced no input callback;
direct input activation did produce one. Do not extrapolate scripted timing to
pointer or keyboard timing. Per-event snapshots include checked, indeterminate,
committed state, callback count, `defaultPrevented`, `isTrusted` and phase;
React synthetic events and native listeners are separately labeled.

## Candidate comparison

| Candidate | Measured result and decision |
| --- | --- |
| Synchronous ref/layout/event repair | Passes ordinary/rejected samples; fails accepted canceled activation for both batching modes. Not production-ready. |
| A: `queueMicrotask` repair | On trusted pointer and Space, repair ran before rollback and final DOM was still false/mixed while committed was true. Scripted `click()`/`dispatchEvent` ran the microtask after rollback and appeared fixed. Reject a microtask-only solution. |
| B: one-shot `setTimeout(0)` | In sampled cases final DOM matched committed props, but a trusted-pointer frame observed false/mixed first; the task writes true/false after native cancellation. This can override native cancellation and exposes temporary form/ARIA/visual mismatch. It is an experiment only, not a recommended production timer. |
| C: native input/change or React `onInput` | Successful activation emitted native input/change; canceled activation emitted neither. React `onInput` ran after native input in this harness. With a rejected controlled checkbox, React had already restored checked=false before native input, so that event did not preserve the originally requested checked=true. Changing the callback to a native event changes public event type, timing and semantics; hydration/replay remains untested. Do not synthesize a React ChangeEvent. |
| D: explicit cancellation limitation | Aligns with existing controls but permits persistent DOM/props/form disagreement when violated. Consumers can reject through controlled state rather than canceling a click; however ancestor cancellation is easy to introduce and the accessibility cost makes this unsuitable without explicit API/accessibility review. |

The experimental task checks node identity and reads the latest layout-committed
ref, but has no timer cancellation, generation/interaction guard, or complete
cleanup contract. It therefore does **not** meet the requested production
invariants. On a trusted rapid double-click with bubble cancellation, the log
recorded two click dispatches but only one React change callback before the
task; the result cannot establish robust repeated interaction. An unmount before
the task did not write to the old node in this particular probe because the ref
was cleared, but the scheduled callback still ran. Immediate/deferred prop
updates, multiple controls, replacement and Strict Mode task races are untested.
Do not use this as a production scheduling pattern.

## Form reset

For the raw controlled checkbox, after accepting checked=true the native
`defaultChecked` remained false. `form.reset()` restored native checked=false
without changing committed React state=true or producing an extra change
callback. FormData followed the now-unchecked DOM. This is an independent
controlled-input divergence; consumer-owned reset must update state, and a
later React commit is not guaranteed if the consumer makes no state change.
Both `form.reset()` and reset buttons showed this result. A consumer reset
handler setting state=false ended with both state and DOM false; preventing
the reset preserved both as true. External-form association and reset immediately followed by
activation have not been verified here. Do not add a global or form listener
without a separate contract and demonstrated need.

## Coverage and remaining gates

Chromium only. Firefox and WebKit executables are not installed; no binaries
were installed. With approval, future runs may install them with
`bunx playwright install firefox webkit`. Accessibility results are Playwright
ARIA snapshots, not manual NVDA/VoiceOver testing. The harness does not prove
hydration/event replay, late external native ancestor cancellation, all ref
lifecycle and race cases, or cross-browser semantics. The release suite checks
the unchanged existing packed Next.js fixture, not a new mixed subpath.

No candidate has established all ten required invariants at a defined event
lifecycle point. In particular, post-task repair trades eventual DOM/prop
agreement for cancellation override, a mismatch window, and stale-interaction
risk. Further isolated study may compare a reviewed successful-native-event API
and an explicit cancellation contract, but either needs callback and
accessibility review. Until a contract, cross-browser evidence, reset behavior,
AT verification, and lifecycle-safe reconciliation are established, **defer**.
