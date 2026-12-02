# TextField Specification

## Status and scope

This is a specification, not authorization to ship a component. The proposed
first contract is a web-native, single-line text input with `filled` and
`outlined` treatments. It adds no runtime, CSS, exports, dependency, or client
boundary. **Canonical** means directly sourced; **translated** means adapted
from an authoritative source for the web; **provisional** means disputed or
insufficiently verified; **web-decision** means a deliberate web API choice.

## Source hierarchy and provenance

1. Material [overview][m-overview], [specifications][m-specs],
   [guidelines][m-guidelines], and [accessibility][m-accessibility] establish
   intent. These live pages cannot be revision-pinned; availability and dynamic
   content limit verification. Do not infer numeric values from screenshots.
2. AndroidX mainline snapshot [`90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04`][revision],
   shared with this repository's Selection Controls, is a reproducible source,
   not a claim that it is the latest release. [TextField.kt][filled],
   [OutlinedTextField.kt][outlined], [TextFieldDefaults.kt][defaults], and
   [TextFieldImpl.kt][decoration] establish public defaults and decoration.
   Generated [filled tokens][filled-tokens] and [outlined tokens][outlined-tokens]
   both say `VERSION: 41.1.19`. Public renderer and generated token conflicts
   are recorded below; AndroidX types, density and layout APIs are not web APIs.
3. [Material Web text fields][material-web] at revision
   `c05b4b23485c803f68ff31cde52506cea5cc555a` are secondary baseline web
   evidence only. Material Web is in maintenance mode, not Expressive parity.
4. [HTML input][html-input], [textarea][html-textarea], [label][html-label],
   [validation][html-validation], [accessible names and descriptions][accname],
   [WCAG 2.2][wcag], and [React input][react-input] govern native web behavior.

Resolve design intent from Material, use the pinned AndroidX public defaults
for implementation candidates, and mark conflicts rather than flattening raw
tokens into renderer behavior. Web standards govern semantics. Foundations are
implementation-facing: Color, Typography, Shape, Elevation, Motion and State.

## Taxonomy and boundaries

Filled and outlined are canonical visual treatments of the same editable
native control, not different web semantics. Propose one `TextField` with
`variant: 'filled' | 'outlined'`, default `filled` (**web-decision**).
The pinned sources do not establish an Expressive size tier, morphing shape,
or additional native treatment. Do not borrow Button sizes. They do provide
Expressive rounded and tonal configurations, described below.

### Expressive configurations (provisional web mapping)

AndroidX [introduced][expressive-change] `roundedShape` and `tonalColors()`
for both treatments. Both rounded shapes currently resolve `cornerMedium`,
but source TODO `b/448727879` says the actual component token is not yet
available. The tonal color implementations carry the same TODO: these are
**canonical public AndroidX configuration** but their eventual generated-token
identity and CSS translation are **provisional**, not finalized system tokens.
AndroidX recommends an inside label with tonal colors.

The tonal filled implementation uses `surfaceContainer` and a transparent
indicator in normal/focused states; error uses `errorContainer` with transparent
indicator. Tonal outlined uses a transparent container and `outlineVariant`
boundary in normal/focused states, `error` for error. Both use `onSurface`
resting input and `onBackground` focused input; label remains `onSurfaceVariant`
except for error. These configurations cannot be silently substituted for the
baseline color/state matrix. Their focus visibility and disabled treatments
need independent web contrast review. The proposed first API deliberately
defers exposing tonal/rounded controls; it does not claim Expressive is absent.

V1 proposes native single-line `text`, `email`, `password`, `tel`, `url`, and
`search`. Use `inputMode` for numeric keyboard hints on textual data; defer
`type=number` because spinbutton, validation, and locale semantics differ.
Defer multiline `<textarea>`, date/time/file, select/combobox, custom
autocomplete, rich text, custom stepper, counter, and interactive end actions.
Native autocomplete is not a combobox. Evaluate decorative icons and affixes
after the initial field; no unsupported slots belong in the initial types.

## Anatomy and proposed native structure

Use a neutral wrapper; inside it a visual container includes one native input,
one real associated `<label>`, and decoration/indicator. Supporting and error
text live outside the visual container. No `contenteditable`, simulated editing,
or `role=textbox`. Preserve input focus, selection, clipboard, IME, spellcheck,
mobile keyboard, autofill, form participation, and native validation.

The visible, nonempty `label: string` and explicit unique `id: string` are
required (**web-decision**); render `<label htmlFor={id}>`. A placeholder is
never the name. Do not provide a competing `aria-label`/`aria-labelledby` in
v1; external-only or visually hidden labels need a separate contract. The
consumer guarantees document-unique IDs, including deterministic IDs used for
support and error elements; no random ID or `useId` is necessary in this
proposal. Associate present supporting/error text with `aria-describedby`,
merging and deduplicating any consumer IDs. Require explicit description IDs:
`id + suffix` alone cannot guarantee document-wide uniqueness.

The canonical anatomy also permits leading/trailing icons, prefix/suffix,
supporting text and error text. Decorative icons, if added later, are hidden
from accessibility and non-focusable. Interactive actions must be sibling
native controls with their own names, never nested inside a wrapping label;
password visibility is not automatic. Affixes do not modify the submitted
value and must not be the sole accessible explanation of units. AndroidX shows
affixes for focused or nonempty fields and hides them with an expanded empty
label; source decoration uses 2dp affix-to-input padding. Their typography,
visibility and assistive-technology treatment need review before v1 exposure.

## Proposed API and ownership

```ts
type TextFieldVariant = 'filled' | 'outlined';
type TextFieldType = 'text' | 'email' | 'password' | 'tel' | 'url' | 'search';
type TextFieldInputProps = Omit<ComponentPropsWithoutRef<'input'>,
  | 'id' | 'type' | 'value' | 'defaultValue' | 'onChange' | 'ref'
  | 'children' | 'aria-label' | 'aria-labelledby' | 'aria-invalid'>;
type TextFieldWrapperProps = Pick<ComponentPropsWithoutRef<'div'>,
  'className' | 'style' | 'dir' | 'lang'>;
type Support =
  | { supportingText?: never; supportingTextId?: never }
  | { supportingText: string; supportingTextId: string };
type ErrorDescription =
  | { errorText?: never; errorTextId?: never }
  | { errorText: string; errorTextId: string };
type TextFieldValue =
  | { value: string; defaultValue?: never; onChange: ChangeEventHandler<HTMLInputElement> }
  | { value?: never; defaultValue?: string; onChange?: ChangeEventHandler<HTMLInputElement> };

type TextFieldProps = TextFieldValue & Support & ErrorDescription & {
  id: string;
  label: string;
  variant?: TextFieldVariant;
  type?: TextFieldType;
  error?: boolean;
  ref?: Ref<HTMLInputElement>;
  inputProps?: TextFieldInputProps;
  wrapperProps?: TextFieldWrapperProps;
};
```

This is an API proposal, not implemented TypeScript. `inputProps` routes `name`,
`form`, `required`, `disabled`, `readOnly`, `minLength`, `maxLength`,
`pattern`, `autoComplete`, `inputMode`, `enterKeyHint`, `placeholder`, and
native events to the actual input. It may accept `aria-describedby`, but not
competing naming, `aria-invalid`, children, or conflicting value/type props.
Wrapper class/style/id routing must be explicit; wrapper must not gain a second
input ID or interactive semantics. No `as`, provider, generic slots, or mirror
input. A controlled read-only field may use a no-op handler under this narrow
proposal; relaxing this requires a reviewed type union. `ref` targets the input.

Support both controlled and uncontrolled input (**web-decision**) because
native forms, autofill and browser-managed editing are useful. Controlled values
must remain strings throughout a mount; `value` and `defaultValue` are mutually
exclusive. Forward the original React `onChange` event, without transforming
text, imposing a custom state machine, or intercepting composition, paste,
undo, selection or speech. Consumers update controlled values synchronously;
native reset resets uncontrolled fields, while controlled reset requires an
owner state update. Do not infer that all autofill emits a particular event.

## Floating labels, autofill and notch

AndroidX default phases: expanded when empty/unfocused; minimized when focused
or nonempty. Disabled and readOnly retain the appropriate value-based phase;
error alone does not change it. Show placeholder only when it does not collide
with the expanded label. The label remains present and associated in every
phase; `autoFocus` is a forwarded native opt-in, not a default.

Prototype CSS `:focus-within`, `:placeholder-shown`, and `:autofill` (including
necessary engine-specific fallback), but do not assume they describe all
password-manager fills, restored values, pre-hydration edits, or unsupported
browser states. A placeholder sentinel has observable accessibility and
placeholder-display consequences; it requires testing, not blind adoption.
Controlled React props alone do not prove DOM autofill state. The safe fallback
is an always-minimized label when the value state cannot be reliably detected;
do not disable autocomplete. Correct first paint and post-hydration behavior
are explicit gates across Chromium, Firefox and WebKit; real password managers
and mobile/assistive technology need manual testing.

Outlined cutout follows the actual rendered label width, logical start and text
scale. Investigate an intrinsic CSS border-gap/legend technique that permits a
transparent container, wraps long labels, and works in RTL and at zoom. Do not
paint a guessed background over the outline or hard-code the notch width.
AndroidX measures its label, but a browser implementation must demonstrate why
measurement is necessary before adding it. Until proven, notch is provisional.

## Geometry and typography

The [Filled layout correction spike](../../../docs/TEXT_FIELD_FILLED_LAYOUT_CORRECTION.md)
demonstrates an intrinsic label/input-row candidate for wrapped labels in
Chromium and Firefox. Its expansion and empty-to-focused layout shift are
web decisions, not canonical Android geometry; its documented browser,
accessibility, focus and autofill gates remain open. Outlined is unchanged.

Values below are canonical Android data, translated one dp to one CSS reference
pixel, not hardware pixels. Browser zoom and text scaling must remain effective.

| Part | Filled | Outlined | Provenance / status |
| --- | --- | --- | --- |
| Minimum container | 56dp high; 280dp Android default minimum width | same | public defaults; web must allow narrower parent/reflow, not force 280px |
| Corner | `cornerExtraSmallTop` | `cornerExtraSmall` | generated tokens; use Shape foundation |
| Boundary | bottom indicator 1dp rest, 2dp focused | outline 1dp rest; public default 2dp focused | public defaults; raw outlined focus token says 3dp |
| Padding | 16dp inline default; labeled vertical padding from defaults | same default inline; labeled padding from defaults | source layout; precise label baseline is layout-dependent |
| Icon boxes | 24dp | 24dp | generated, future slots only |
| Supporting | below container, 4dp top gap | same | decoration implementation |
| Affix gap | 2dp | 2dp | decoration implementation, future only |
| Input / expanded label | `bodyLarge` | `bodyLarge` | generated tokens |
| Minimized label / supporting | `bodySmall` / `bodySmall` | same | decoration interpolation / generated supporting token |

The precise placement of expanded/minimized labels and the cutoff must follow
the measured text/layout algorithm rather than invented fixed coordinates.
The 56dp minimum is not a fixed height: support zoom, long labels and wrapping
support text. Prefix/suffix and placeholder use the input text style unless
review of the pinned decorator shows an override. Error text uses supporting
typography. A future counter requires an explicit counting contract: HTML
`maxLength` counts UTF-16 code units, not grapheme clusters; code points and
user-perceived characters can differ. No counter is specified for v1.

## Color and state mappings

Generated semantic role inputs are canonical; web compositing and selector
behavior are translated. Do not copy numeric foundation values or apply
whole-control opacity. `onSV` below means `onSurfaceVariant`.

| State | Filled container / indicator | Outlined container / outline | Input / label / supporting |
| --- | --- | --- | --- |
| Rest | `surfaceContainerHighest` / `onSV` | transparent / `outline` | `onSurface` / `onSV` / `onSV` |
| Hover tokens | same / `onSurface` | transparent / `onSurface` | `onSurface` / filled `onSV`, outlined `onSurface` / `onSV` |
| Focus | same / `primary` | transparent / `primary` | `onSurface` / `primary` / `onSV` |
| Error | same / `error` | transparent / `error` | `onSurface` / `error` / `error` |
| Error hover tokens | same / `onErrorContainer` | transparent / `onErrorContainer` | `onSurface` / `onErrorContainer` / `error` |
| Error focus | same / `error` | transparent / `error` | `onSurface` / `error` / `error` |
| Disabled tokens | `onSurface` × .04 / `onSurface` × .38 | transparent / `onSurface` × .12 | `onSurface` × .38 per part |

Generated tokens set placeholder and prefix/suffix to `onSV`, ordinary caret
to `primary`, error caret to `error`; ordinary icons use `onSV`, error trailing
icon uses `error`, and error-hover trailing icon uses `onErrorContainer`.
The filled/nonempty value does not itself create a different color state.
ReadOnly uses enabled colors (**web-decision**, not a claimed Material token).

Important public-renderer conflicts: the filled defaults use
`surfaceContainerHighest` even for disabled container rather than the raw
disabled `onSurface` × .04 token; public `TextFieldColors` resolves enabled,
error and focus, not generated hover-specific colors. Outlined focused generated
width is 3dp while public `FocusedBorderThickness` is 2dp. Treat raw hover and
disabled-container alternatives as **provisional**, follow public defaults as
the initial candidate, and review contrast/browser compositing before CSS.
Disabled takes precedence over error, then focused/error, then rest. Do not
mistake native `:invalid` for an application-selected error presentation.

The field uses part-specific indicator/label changes, not automatically the
Button state-layer model. Consult Interaction State foundations only where
applicable, gate hover on `(hover: hover) and (pointer: fine)`, and do not
invent a pressed overlay. Native focus and `:focus-visible` differ: focus
drives label/indicator while keyboard focus must remain independently visible.
Contrast-test indicator and any additional ring against adjacent surfaces in
light/dark, error, zoom and forced colors; no selection-control ring is assumed.

## Error, accessibility and form semantics

An explicit `error` controls Material presentation and `aria-invalid`;
application validation decides when to show it, not `:invalid` on initial
required empty fields. When `errorText` exists and error is true, present it
as the active description; otherwise present supporting text. Do not make
every message an assertive live region. Specify and test any desired announcement
policy separately. Error needs text or another non-color cue; a decorative icon
alone is insufficient. Required uses native `required` and visible indication
that is not color-only. Disabled uses native `disabled` and is excluded from
successful controls; readOnly remains focusable, selectable and submittable
subject to native type rules. Never use `aria-disabled` as a substitute.

Use logical layout and inherited direction, without forcing input text direction
or mirroring consumer glyphs. Long labels/support text must reflow at narrow
widths and high zoom. No viewport-driven variant switch. Forced colors must
retain a system-color boundary, legible label and input, distinct focus,
disabled/readOnly and a non-color error indication; allow UA adjustment, do not
set `forced-color-adjust: none`. Native actions, when later specified, need
their own visible focus. Preserve cursor, selection and native high contrast.

## Motion, elevation and SSR

AndroidX decoration associates label progress with `FastSpatial`, placeholder
and affix opacity with `FastEffects`, and label-color transitions with effects
motion. These are implementation associations, not finalized web component
tokens. Map to existing Motion foundation and use immediate final states until
a reviewed renderer exists; no invented spring, ripple, or arbitrary curve.
Reduced motion preserves final labels, focus and feedback. Both treatments are
flat: use elevation level0; no shadow or `z-index` follows from the field.

The candidate uses explicit IDs, native DOM and CSS without hooks, measurement,
browser globals, or `use client`. SSR markup is not proof of RSC or hydration
correctness: Next.js interactive controlled callbacks must originate in a
consumer Client Component; uncontrolled server-rendered use may still need
client code for richer behavior. Test SSR, pre-hydration typing, restored values,
autofill, hydration and resets in a packed Next.js consumer. If reliable label
state requires imperative synchronization, first specify the exact client
boundary and package entry, and prove lifecycle/cancellation behavior; do not
repeat the indeterminate-checkbox assumptions.

## Future stories and test gates

- Stories: both variants; empty/nonempty/focus, disabled/readOnly, required,
  error/support, placeholder, controlled/uncontrolled, form submission/reset,
  light/dark, RTL, forced colors, reduced motion and long-label zoom/reflow.
  Document future icons/affixes, IME and autofill without implying they are
  supported; password-manager and real IME demonstrations may be manual.
- Unit tests: native input, associated name/description, ref and routing,
  conflicting types/values, native events, validity policy, source mappings,
  SSR markup and public exports when implementation begins.
- Browser tests: native editing, composition, caret/selection, focus, form
  submission/reset, disabled/readOnly, all label phases, notch/RTL/reflow,
  hover capability, forced colors, reduced motion, hydration and autofill.
  Run real Chromium/Firefox/WebKit where available; do not claim manual AT or
  password-manager coverage from mocks. Extend the packed Next.js fixture and
  keep existing release gates unchanged.

## Implementation order and unresolved gates

1. Validate native input API, unique IDs, controlled/uncontrolled and real
   autofill/SSR behavior with a small non-production browser experiment.
2. Implement filled plus essential label, support/error and native forms after
   focus and state contrast review; then outlined after notch feasibility.
3. Separately review decorative icons and affixes, multiline, then interactive
   trailing actions. Each expands semantics and tests; do not expose early.

Open gates: 3dp generated versus 2dp public outlined focus; raw versus public
hover/disabled mappings; precise padding and label positioning; collision-free
description-ID validation; autofill/restoration detection and `:placeholder-shown` fallback;
long-label notch without surface-colored masking; focus contrast/forced colors;
IME, assistive technology and cross-browser hydration. No current source proves
an additional Expressive size tier or permits invented component motion. Review
the documented Expressive rounded/tonal configuration before any public API.

[m-overview]: https://m3.material.io/components/text-fields/overview
[m-specs]: https://m3.material.io/components/text-fields/specs
[m-guidelines]: https://m3.material.io/components/text-fields/guidelines
[m-accessibility]: https://m3.material.io/components/text-fields/accessibility
[revision]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04
[expressive-change]: https://android.googlesource.com/platform/frameworks/support/+/c638637a8d580ec88d462187197e5d5f2b969bff
[filled]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/TextField.kt
[outlined]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/OutlinedTextField.kt
[defaults]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/TextFieldDefaults.kt
[decoration]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/internal/TextFieldImpl.kt
[filled-tokens]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/FilledTextFieldTokens.kt
[outlined-tokens]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/OutlinedTextFieldTokens.kt
[material-web]: https://github.com/material-components/material-web/blob/c05b4b23485c803f68ff31cde52506cea5cc555a/docs/components/text-field.md
[html-input]: https://html.spec.whatwg.org/multipage/input.html
[html-textarea]: https://html.spec.whatwg.org/multipage/form-elements.html#the-textarea-element
[html-label]: https://html.spec.whatwg.org/multipage/forms.html#the-label-element
[html-validation]: https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#the-constraint-validation-api
[accname]: https://www.w3.org/TR/accname-1.2/
[wcag]: https://www.w3.org/TR/WCAG22/
[react-input]: https://react.dev/reference/react-dom/components/input
