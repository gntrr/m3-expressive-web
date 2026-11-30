# Indeterminate Checkbox Specification and Architecture Review

## Executive summary and status

This is a proposed contract, not authorization to implement. Preserve the existing
binary `Checkbox` unchanged. Recommend a separate controlled
`IndeterminateCheckbox` at an explicit client-capable subpath. It owns native
`indeterminate` synchronization, including the rejected-update/no-render case.
Native mixed semantics cannot be present in server HTML before JavaScript runs.
Implementation remains gated on event ordering, reset, packaging and browser/AT
verification described below. No Material revision is advanced by this record.

Classifications: **canonical** means directly specified by the cited source;
**translated** means source information expressed for the web; **provisional**
means a source branch, browser behavior or design decision needs further review;
**web-decision** means an explicit library contract where Material is silent.

## Sources and existing boundaries

- AndroidX Material3 revision [`90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04`][ax],
  [`Checkbox.kt`][ax-checkbox], and [`CheckboxTokens.kt`][ax-tokens], generated
  version `41.1.19`, are the pinned Material sources. `TriStateCheckbox` is
  Android evidence, not a mandate to copy its state type or click semantics.
- The [selection-controls specification](./SPEC.md), [binary implementation](../checkbox/Checkbox.tsx),
  [API stability record](../../../docs/API_STABILITY.md), and
  [architecture audit](../../../docs/V0_ARCHITECTURE_AUDIT.md) govern this
  repository. Checkbox is presently binary, controlled, native and has no
  library client directive.
- [HTML input][html], [form submission][submission], [HTML-ARIA][html-aria],
  [HTML accessibility mappings][html-aam], and [WAI checkbox guidance][wai]
  govern native checkedness, accessibility and interaction. [React input][react-input],
  [refs][refs], [layout effects][layout], [client boundaries][client], and
  [Next.js client components][next] govern rendering and hydration.

## Native state model

`checked` and `indeterminate` are independent IDL properties (**canonical**).
Mixed affects presentation and accessibility, not successful-control value or
required validity. The table assumes an enabled, named, form-associated input;
`required` validity is shown only when required. An accepted native activation
first toggles checkedness and clears indeterminate. Disabled controls do not
activate, submit, or participate in constraint validation.

| checked | indeterminate | Visual / native accessibility | FormData and required | Native activation; retained controlled props |
| --- | --- | --- | --- | --- |
| false | false | unchecked / false | omitted; invalid | true, false; restore false, false |
| true | false | check / true | submitted; valid | false, false; restore true, false |
| false | true | dash / mixed | omitted; invalid | true, false; restore false, true |
| true | true | dash / mixed | submitted; valid | false, false; restore true, true |

The native accessibility mapping is normative; actual browser and assistive
technology exposure still requires the tests below. A successful input without
an explicit value submits HTML's `on`. No mixed form value or three-state cycle
is invented. If activation is canceled, HTML's canceled-activation steps restore
the pre-activation checked and indeterminate values; distinguish this from a
consumer simply declining the requested change. Native radio/checkbox input
events, label activation and disabled-fieldset behavior remain browser-owned.

## SSR, hydration and naming

HTML serializes `checked` but has no serializable `indeterminate` content
attribute. The server may render a dash from a prop-backed visual attribute, but
that is **visual only**: the actual input has binary checked accessibility until
client synchronization. A `data-*` attribute never creates native mixed
semantics. `aria-checked="mixed"` is not a substitute: HTML-ARIA requires that
ARIA not contradict native checkedness/indeterminateness.

Before hydration and with JavaScript disabled, native activation remains binary
and can make a server-rendered dash stale; a pre-hydration event may also change
the DOM before React takes ownership. Hydration must avoid assuming that server
markup contains the mixed IDL state, preserve valid checked markup, and apply
the property on the actual input upon attachment. React event replay and an
interaction occurring before hydration are not equivalent to a guaranteed
controlled callback: test them in the packed Next.js fixture. After hydration,
the committed props govern both independent properties. There is no promise of
native mixed accessibility, synchronized visual feedback, or controlled behavior
without working client JavaScript (**canonical limitation/web-decision**).

Consumers supply a stable accessible name using a native associated label or
valid ARIA naming. Keep it unchanged across states. One native input remains
focusable and receives Space, labels and disabled behavior natively; do not add
an ARIA role, `aria-checked`, simulated click, custom key handler or mirror input.

## Architecture alternatives

| Option | Assessment |
| --- | --- |
| A: add client boundary to existing Checkbox | Can provide native sync, but alters existing server import boundary and stable binary behavior; increases migration and regression scope. Reject for v1. |
| B: separate `IndeterminateCheckbox` and subpath | Native sync owned by library; explicit opt-in, unchanged binary graph, one additional API and entry. Recommend. |
| C: a different client Checkbox at a dedicated subpath | Isolated and technically possible, but two meanings for `Checkbox` and duplicate import names invite accidental substitution; reject for clarity. |
| D: consumer synchronizes a binary input ref | No library boundary, but ref-only semantics can diverge from binary-only visual styling, especially after native activation; transfers critical accessibility correctness to every consumer. Reject as supported contract. |

All options still need a browser to set the native property and have the same
pre-hydration limitation. B's shared private visual renderer is acceptable only
if it preserves binary markup, behavior, size and independent imports. Do not
refactor binary merely to share code. Mixed and binary need separate CSS state
selectors even if their structural aliases later share implementation.

## Proposed API and client entry

```ts
type IndeterminateCheckboxProps = CheckboxProps & {
  indeterminate: boolean;
};
// CheckboxProps requires checked and onCheckedChange(checked, event), and
// forwards ref to the actual HTMLInputElement.
```

This intentionally requires both state axes (**web-decision**); the parent
owns them. There is no `defaultIndeterminate`, uncontrolled mode, mixed union,
duplicate `onChange`, `aria-checked`, role override, or extra callback. The
existing callback receives the browser's next checked value and original React
`ChangeEvent<HTMLInputElement>` exactly once; it does not prescribe how the
parent derives mixed state. Consumers pass handlers from a Client Component;
function props cannot cross an RSC server-to-client serialization boundary.

Proposed public import: `m3-expressive-web/components/indeterminate-checkbox`.
Put `'use client'` at the start of the future client component module and ensure
the *published public entry* is itself recognized as a client boundary. Do not
add the directive to `Checkbox`, `components/index`, or root. Initially omit
mixed value re-exports from both barrels to keep the server graph explicit; this
is a deliberate exception to current component-export policy requiring review.
A Server Component can import the client reference, but this proposed required
callback normally must be supplied by a consumer Client Component; ordinary
event functions cannot be serialized across the server boundary. A module
re-export is not itself proof that all components become client-only, nor proof
that a particular bundler preserves boundaries: verify the actual packed graph.

`tsup.config.ts` uses unbundled ESM source entries, explicit declaration entries,
and external React; `package.json` has explicit exports. Future work must add an
export and declaration entry, inspect the generated module and entry for a
leading directive, and run a packed Next App Router fixture. Do not assume tsup
preserves directives merely because the source contains one. If a wrapper or
dedicated build is needed, apply it only to this entry. Add targeted allowlisting
for this approved boundary while retaining or adding negative checks for all
unrelated entries. Current release scripts do not appear to have a dedicated
client-directive audit, so add an explicit allowlist-based check rather than
claiming such a gate already exists. Preserve MCU isolation and existing raw budgets; measure a new entry
and justify its own budget rather than raising existing limits. Verify ESM,
declarations, external React, root/binary imports and client chunks independently.

## DOM synchronization and activation contract

Recommended design (**provisional until browser tests pass**):

**Spike finding:** The proposed combination below is not sufficient for all
cases. In Chromium 151, an ancestor canceling click while the consumer accepts
the change leaves DOM checkedness and indeterminate reverted to their old values
after the new React state commits, for both batched and `flushSync` updates.
See [the feasibility spike](../../../docs/INDETERMINATE_CHECKBOX_SPIKE.md).
Do not authorize production on the basis of this algorithm until cancellation
and the other outstanding gates are resolved.

Phase 2 additionally reproduced the checkedness mismatch in raw controlled
React checkbox, radio and switch inputs and representative existing library
controls. A microtask repair failed for trusted pointer and keyboard activation
even where scripted activation appeared to pass; a one-shot task introduced
an observable mismatch and cancellation/race concerns. See the
[phase 2 report](../../../docs/INDETERMINATE_CHECKBOX_SPIKE_PHASE_2.md).

1. A composed callback ref stores the actual input, sets its `indeterminate`
   from the committed prop on attachment, then forwards the native node to the
   consumer's object or callback ref. Never mutate a ref during render.
2. A client layout effect reasserts the committed `indeterminate` after commits,
   including prop updates and node replacement. `useEffect` alone is too late
   to avoid a post-hydration paint mismatch. Neither an object ref alone nor a
   prop-dependent effect alone repairs an activation with no subsequent render.
3. In the native React change handler, capture `event.currentTarget.checked`,
   invoke `onCheckedChange` once with that value and the original event, and
   in `finally` restore the mounted input's indeterminate property to the latest
   **committed** prop, not a speculative next prop. React owns restoration of
   controlled `checked`; a subsequent committed prop change wins through the
   layout effect. Do not reset checked inside the callback before it is read.
   This explicitly repairs native clearing when the consumer retains mixed=true
   without rendering. A synchronous `flushSync` update, cancellation by an
   ancestor, reentrant activation, unmount and thrown callback must be tested;
   do not overwrite a newer committed value or a detached/replaced node.
4. A callback ref is not a substitute for update synchronization. Correctly
   compose React 19 callback-ref cleanup return functions, clear object refs on
   detach, avoid duplicate cleanup or stale nodes, and make attach/effect logic
   idempotent under Strict Mode and remount. `disabled` and disabled fieldsets
   do not bypass synchronization; native activation produces no callback.

HTML's legacy pre-activation clears mixed before the change callback; canceled
activation may restore the former state after event dispatch. React's event and
controlled restoration timing is an implementation detail, not a portable API
guarantee. No timer, polling, mutation observer or global listener is authorized.
An executable proof across React 19 and supported browsers is an implementation
gate; if the proposed synchronous combination fails a supported case, revisit
the contract before shipping rather than asserting it is solved.

### Forms and reset

`name`, `value`, `required`, `form`, and `disabled` retain native meaning;
external form association works through the input's `form` attribute. Native
reset restores checkedness from default checkedness, does not constitute a
controlled state update, and must not be assumed to reset `indeterminate`.
Parents own a controlled reset and update both props in their form reset
handler. A native reset without a corresponding parent commit can temporarily
diverge from controlled `checked`; React is not promised to restore it in the
absence of a render. Test external forms, canceled reset, a reset with unchanged
props, and a controlled reset. Do not claim automatic reset synchronization or
add a global form listener. If stronger no-render reset guarantees are required,
an independently reviewed local form-owner strategy is a gate.

## Visual geometry and state composition

Pinned `Checkbox.kt` interpolates the mixed path to the horizontal center:
for the **flag-on**, 18dp path it runs from (0.25, 0.5) through (0.5, 0.5)
to (0.75, 0.5). At 18 CSS px this is (4.5, 9)–(13.5, 9): a 9px centerline,
2px square-cap stroke (11px total painted length), centered in the box.
Translation is 1dp to 1 CSS reference pixel. The legacy default-off branch
uses a 20dp box and x coordinates 0.2–0.8, giving a 12dp centerline. Choosing
flag-on geometry to match today's binary checkmark and 18px box is
**provisional**, not a claim that AndroidX defaults to that branch. The box has
the existing 2px component corner and the actual target/state layer is 40px;
the application owns non-overlapping 48px touch-target composition.

Mixed takes precedence over `:checked` visually in both checked combinations;
disabled overrides interactive treatment, then transient active, focus-visible,
hover, rest follow the Interaction State foundation. Mixed uses the same selected
box roles as the existing Checkbox: `primary` with `onPrimary` dash; disabled
uses `onSurface` at 0.38 and `surface` dash. Source token and renderer differences,
state-layer `onSurface` and external secondary focus ring remain provisional
as documented in the family specification. Use level0, existing foundation
opacities and colors; no whole-control opacity, new motion, ripple or z-index.
Focus remains visible outside clipping. Forced colors require a system-color
boundary, mark and focus indicator, respecting user-agent adjustments.

## Accessibility and verification plan

Test native `indeterminate`, checkedness, form data and required validity for
all four combinations; visual dash precedence must include checked=false.
Inspect Chromium's actual accessibility tree for role/name/checked=mixed after
hydration and both boolean states; inspect Firefox and WebKit accessibility
exposure using available platform tools. Axe is complementary, not proof of
mixed state. Record browser/OS/version and limitations; manually test NVDA with
Firefox or Chromium and VoiceOver with Safari, including state announcements,
label, Space, focus and disabled. No screen-reader or cross-browser verification
has been performed as part of this specification.

Future unit and real-browser tests must cover initial SSR markup; hydration and
pre-hydration interaction; all prop updates; controlled callback event identity,
count and native next value; accept, reject and retain-mixed without rerender;
normal and canceled activation; direct, implicit/explicit label and Space;
disabled input and fieldset; ref object, callback cleanup, replacement, Strict
Mode and unmount; form submission, external association, required and reset;
forced colors, focus-visible and visual/native agreement. Run real browser
tests rather than only CSS string assertions.

The packed Next.js production fixture must render server HTML, inspect the
client-entry boundary and hydration, observe mixed state and controlled
interactions, test pre-hydration limits where feasible, and prove ordinary
binary imports retain their server behavior. Inspect emitted directives, exports,
declarations, React externalization, MCU isolation and measured entry sizes.

## Implementation gates and unresolved questions

1. Review the required two-boolean public API and dedicated subpath/barrel policy.
2. Prove the event-time repair with React 19 across supported browsers, including
   canceled activation, synchronous commits, exceptions and ref replacement.
3. Review the documented native reset limitation and whether a stronger local
   reset contract is necessary; test it before making any guarantee.
4. Verify packaged client-directive survival and isolation without weakening
   existing negative checks or budgets; retain binary behavior.
5. Review the pre-hydration and no-JS discrepancy with accessibility owners.
6. Perform and record browser accessibility-tree and real AT verification.
7. Approve flag-on dash geometry and contrast/forced-colors results; do not
   silently present it as the default AndroidX renderer.

[ax]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04
[ax-checkbox]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Checkbox.kt
[ax-tokens]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/CheckboxTokens.kt
[html]: https://html.spec.whatwg.org/multipage/input.html#checkbox-state-(type=checkbox)
[submission]: https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constructing-the-entry-list
[html-aria]: https://www.w3.org/TR/html-aria/
[html-aam]: https://www.w3.org/TR/html-aam-1.0/#input-type-checkbox
[wai]: https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/
[react-input]: https://react.dev/reference/react-dom/components/input
[refs]: https://react.dev/reference/react-dom/components/common#ref-callback
[layout]: https://react.dev/reference/react/useLayoutEffect
[client]: https://react.dev/reference/rsc/use-client
[next]: https://nextjs.org/docs/app/getting-started/server-and-client-components
