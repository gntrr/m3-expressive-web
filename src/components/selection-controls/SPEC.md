# Selection Controls Specification

## Closeout decision

Radio, Switch, and binary Checkbox are implemented. IndeterminateCheckbox is
deferred; no production mixed-state implementation is authorized. Preserve the
[first spike](../../../docs/INDETERMINATE_CHECKBOX_SPIKE.md),
[phase 2 report](../../../docs/INDETERMINATE_CHECKBOX_SPIKE_PHASE_2.md), and
experimental reproduction. The phase 2 cancellation mismatch was reproduced in
Chromium 151 / React 19.2.8 for raw native React inputs, Checkbox, Radio, Switch,
and both segmented-button groups; it is not a cross-browser conclusion.
Reject changes by retaining controlled props; do not accept an update while
canceling its native activation. Consumers own controlled reset updates. These
are not a complete cancellation solution. Synchronization, Firefox/WebKit,
NVDA/VoiceOver, client-subpath packaging, hydration, and lifecycle remain gates.

### Binary Checkbox implementation reconciliation

Revision `90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04`, token version 41.1.19,
has a default-off `isCheckboxStylingFixEnabled` flag. Its enabled path uses the
18dp container and a check path at normalized coordinates (0.25, 0.5),
(0.4, 0.65), (0.75, 0.3), with 2dp square-cap stroke. The SVG translates that
path to 18 CSS pixels; choosing this flag-on geometry over the legacy 20dp
renderer is provisional. The private 2px corner is component geometry, not a
system shape token. Default colors resolve by enabled/checked rather than the
generated transient outline roles; this source discrepancy is provisional.

The legacy ripple inherits content color; the flag-on renderer supplies its
indicator color (primary checked, transparent unchecked). Since neither is a
complete web state-layer contract, this implementation uses onSurface for both
as a provisional web decision and uses the State foundation opacities. Disabled
outline/container uses onSurface at 0.38 composited over the actual background;
the disabled mark is surface. No whole-control opacity is applied. Motion source
uses DefaultSpatial for check geometry and FastEffects/DefaultEffects for box
out/in; the web renderer switches immediately without animation.

The 18px box is centered in a real 40×40px native target/state-layer layout.
It does not guarantee Material's 48dp touch target; an associated label or
parent can supply non-overlapping extra area. The external 2px secondary focus
ring is provisional. For seed #6750A4, tonalSpot, standard contrast, secondary
against surface is 6.05:1 light / 11.30:1 dark; against primary 1.00:1 /
1.01:1, onPrimary 6.06:1 / 6.09:1, and onSurfaceVariant 1.00:1 / 1.34:1.
It is separated from the indicator; arbitrary consumer backgrounds require
review. Forced colors use Highlight, HighlightText, CanvasText and GrayText.

Checkbox v1 is binary: it exposes no indeterminate or mixed state. `className`
and `style` apply to the native input. The consumer owns state and form reset;
Next.js interactive use needs a consumer Client Component boundary, which can
be prerendered. Native indeterminate remains a separate implementation gate.

### Switch implementation reconciliation

At pinned revision `90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04`, generated
tokens 41.1.19 specify transient handle/icon colors, but public `SwitchColors`
resolves enabled and checked only. The renderer therefore uses `outline` /
`surfaceContainerHighest` for unchecked thumb/icon and `onPrimary` /
`onPrimaryContainer` for checked thumb/icon in every enabled interaction.
The selected icon token is explicitly outdated, but is still the public default;
retaining it is provisional, not a claim that it is the latest design intent.

AndroidX ripple inherits content color rather than defining a switch-specific
state-layer token. This implementation chooses `onSurface` for both modes as a
provisional web decision and uses the foundation state opacity variables.
Every disabled part is composited separately against semantic `surface`, as in
AndroidX, even when the actual consumer background differs. No wrapper opacity
is used. Current CSS `color-mix(in srgb, ...)` is a translated rendering policy.

The 52×32px track is centered in a real 60×40px input/layout box. Thumb centers
are 16px from track start/end, so the 40px state layer occupies the box at each
endpoint. Thumb widths are 16px off, 24px on or off with icon, 28px pressed;
insets within the track are respectively 8px, 4px, and 2px. Logical start/end
preserves the geometry in RTL. No invisible target expansion is applied; the
parent or a native label should address the 48dp Material touch recommendation.

The external 2px `secondary` focus ring is provisional. For seed `#6750A4`,
tonalSpot, standard contrast, secondary versus surface is 6.05:1 light and
11.30:1 dark; versus primary 1.00:1 / 1.01:1, surfaceContainerHighest 4.95:1 /
8.92:1, outline 1.50:1 / 2.70:1, and onPrimary 6.06:1 / 6.09:1. The outer
ring is separated from the track and thumb; those comparisons do not establish
contrast on arbitrary consumer backgrounds. Forced colors use `CanvasText`,
`GrayText`, and `Highlight`; no forced-color adjustment is disabled.

Switch uses native checkbox checked/form behavior and a stable consumer label.
`className` and `style` apply to the input. React state owns form reset.
Next.js controlled usage belongs inside a consumer Client Component boundary,
which is prerendered; the library renderer itself has no client directive.

### Radio implementation reconciliation

The pinned AndroidX public `RadioButtonColors` resolves the enabled icon from
checked state, not transient interaction: unchecked is `onSurfaceVariant` and
checked is `primary`. Generated transient icon tokens differ; following the
public renderer is provisional. Android ripple color comes from content color,
not necessarily the icon; this web implementation uses `onSurface` for both
state layers as a web decision. Disabled ring and dot use `onSurface` at 0.38.

The native input occupies a real 40 CSS-pixel layout box, with a 20px ring,
2px stroke, 10px visible dot and 40px state layer. This translated target does
not itself meet Material's 48dp touch recommendation; associated native labels
or parent layout may enlarge it without overlapping neighbors. The external
2px `onSurface` focus outline is provisional: for seed `#6750A4` tonalSpot at
standard contrast, its contrast against light/dark surface is 12.09/15.40:1,
against primary 1.99/1.36:1, and against onSurfaceVariant 1.99/1.83:1.
Its separation from the indicator is important; arbitrary backgrounds need
consumer verification. Forced colors use `Highlight` for focus, `CanvasText`
for enabled geometry and `GrayText` for disabled geometry.

`className` and `style` apply to the native input; the wrapper is private.
The parent must synchronize controlled group members and handle form reset;
native reset alone does not update React state. Motion remains immediate.
React SSR can render the control, but a Next.js App Router Server Component
cannot directly emit its event handler: controlled Radio must be rendered
within a consumer Client Component boundary, which Next.js can prerender.

## Status and source hierarchy

This record specifies three web-native primitives: `Checkbox`, `Radio`, and
`Switch`. Radio, Switch, and binary Checkbox are implemented; mixed Checkbox is deferred.
It does not authorize a generic SelectionControl, RadioGroup, bundled icons,
animation, drag behavior, or a provider.

Classifications: **canonical** means directly specified by a pinned source or
web standard; **translated** means source data expressed for CSS/HTML;
**provisional** means source evidence conflicts or does not establish a web
recipe; **web-decision** means a library policy. All dp-to-CSS-pixel mappings
below are translated 1:1 reference units, not physical pixels.

1. Material [checkboxes][m-checkbox], [radio buttons][m-radio], and
   [switches][m-switch] establish design intent. Live pages are not pinned.
2. AndroidX mainline revision
   [`90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04`][revision], checked
   2026-11-27, supplies [Checkbox.kt][checkbox], [RadioButton.kt][radio], and
   [Switch.kt][switch]. Generated [checkbox tokens][checkbox-tokens],
   [radio tokens][radio-tokens], and [switch tokens][switch-tokens] are all
   `41.1.19`. This is a pinned mainline snapshot, not a promise about an
   AndroidX release version.
3. [Material Web][material-web] at
   `c05b4b23485c803f68ff31cde52506cea5cc555a` is secondary baseline web
   evidence, not Expressive parity.
4. [HTML input][html], [HTML labels][label], [ARIA checkbox][aria-checkbox],
   [ARIA radio][aria-radio], [ARIA switch][aria-switch], [HTML-ARIA][html-aria],
   [WCAG target size][target], [focus-visible][focus], [forced colors][forced],
   and [reduced motion][reduced] govern web behavior.

Use repository Color, Shape, Elevation, Motion, and Interaction State foundations
for implementation; typography belongs to the consumer's label. Component
geometry is component data, not a new system-shape scale. Raw Android types,
semantics, ripple, density, and animation implementations are not web APIs.

## Boundaries and native semantics

| Primitive | Native input | Persistent state | Group / form behavior | Classification |
| --- | --- | --- | --- | --- |
| Checkbox | `type="checkbox"` | binary checked; indeterminate deferred | checked named inputs submit `value`; unchecked inputs do not | canonical web |
| Radio | `type="radio"` | checked | same form owner, tree, nonempty `name` group; one value | canonical web |
| Switch | `type="checkbox" role="switch"` | checked, binary only | native checkbox form and validation behavior | translated / web-decision |

Switch conveys on/off semantics; WAI's checkbox-backed switch example uses the
native `checked` state, not a separate `aria-checked`. Keep its label stable as
the state changes. Native Space activates all three; radio Arrow behavior comes
from the browser and can vary by browser/platform. Do not add custom key or
roving-tabindex handlers. `disabled`, `required`, `name`, `value`, `form`, and
validation remain native. A required checkbox/switch must be checked; one
required radio makes its native group require a checked member. Disabled
controls are excluded from successful form controls and constraint validation.
If no `value` is supplied, checkbox/radio HTML defaults apply. No mirror input.

Use a real native `<label>` wrapping the control or `htmlFor` with a
consumer-supplied `id`; never generate random IDs. `aria-label` and
`aria-labelledby` are alternatives where appropriate, not mandatory if a
native label names the input. `title` alone is inadequate. Group related
radios in a consumer-owned `fieldset`/`legend`. A standalone controlled Radio
is sufficient for v1; a future RadioGroup needs a demonstrated grouping/layout
need and a separate specification. No automatic name or exclusivity across
different native groups is promised.

## Controlled APIs

These are proposed contracts, not implementation authorization:

```ts
type NativeInputProps = Omit<ComponentPropsWithoutRef<'input'>,
  | 'type' | 'children' | 'checked' | 'defaultChecked' | 'onChange'
  | 'role' | 'aria-checked' | 'aria-disabled' | 'ref'
>;

type CheckboxProps = NativeInputProps & {
  checked: boolean;
  onCheckedChange: (checked: boolean, event: ChangeEvent<HTMLInputElement>) => void;
  ref?: Ref<HTMLInputElement>;
};
type RadioProps = NativeInputProps & {
  checked: boolean;
  name: string;
  value: string;
  onCheckedChange: (checked: boolean, event: ChangeEvent<HTMLInputElement>) => void;
  ref?: Ref<HTMLInputElement>;
};
type SwitchProps = NativeInputProps & {
  checked: boolean;
  onCheckedChange: (checked: boolean, event: ChangeEvent<HTMLInputElement>) => void;
  checkedIcon?: ReactElement;
  uncheckedIcon?: ReactElement;
  ref?: Ref<HTMLInputElement>;
};
```

All three are controlled (**web-decision**). `onCheckedChange` receives
`event.currentTarget.checked` and the original change event; no internal state,
`defaultChecked`, or duplicate `onChange` callback. Parent state owns resets and
radio group selection. Radio change normally fires on the newly checked input,
not the input automatically unchecked by native group behavior. `name` and
`value` are required for the Radio contract. Forward safe input attributes and
events, including `aria-label`, `aria-labelledby`, `aria-describedby`,
`required`, `disabled`, and a native input ref. Exclude children, role/state
overrides, and `type`; no polymorphism. Authors must provide an accessible name.

The control's wrapper may hold an accessible, visually hidden native input plus
an `aria-hidden` visual sibling. The wrapper itself is noninteractive and has
no role, tab stop, or label. Do not hide the input using `display:none`,
`visibility:hidden`, `aria-hidden`, or `disabled` in place of a native disabled
attribute. Focus must remain on the input, and its visible focus indication
must not be clipped. The implementation must test both implicit wrapping label
and `htmlFor` associations with pointer, touch, keyboard, and form submission.

## Checkbox indeterminate and SSR

`checked` and `indeterminate` are independent HTML states. A mixed checkbox
can still be checked for submission and validity; `indeterminate` affects the
presentation/accessibility state, not whether the name/value is submitted.
Native activation clears the DOM indeterminate property and toggles checked;
the owner decides the next controlled state. The callback reports the native
next boolean, not an invented three-state cycle.

HTML cannot serialize `input.indeterminate`; the DOM property must be set
imperatively. A future mixed-state implementation needs a client boundary and
ref synchronization after mount and updates, including restoring indeterminate
after native activation when the controlled prop remains true. React ref
composition, form reset, Strict Mode, disabled transitions, and hydration must
be tested. SSR can serialize `checked` but cannot initially expose native
mixed state. A data attribute can render a mixed visual on the server, but it
does not provide native mixed accessibility semantics; `aria-checked="mixed"`
on a native checkbox is not an approved substitute for a mismatched DOM
property without browser/AT review. Do not claim no-JavaScript mixed semantics.

**Implementation gate:** either isolate indeterminate synchronization in an
explicit client-capable entry with documented pre-hydration limitations, or
ship a binary-only SSR-safe Checkbox first and defer `indeterminate`. Do not
add `"use client"` to the entire family casually. Browser/AT verification must
resolve the final entry boundary before mixed support is implemented.

## Anatomy, geometry, and targets

| Control | Canonical Android geometry | Web interpretation |
| --- | --- | --- |
| Checkbox | 18dp square container and icon, 2dp rounded corner, 2dp unselected outline, 40dp state layer | 18px visual, 2px component-specific radius and outline; no existing system corner equals 2px |
| Radio | 20dp icon, 40dp state layer; implementation uses 2dp ring stroke and 12dp dot-size parameter, drawing actual dot radius as `12/2 - 2/2` = 5dp | 20px outer visual, 10px drawn dot, 2px ring; source implementation, not a generated dot token |
| Switch | 52×32dp track, 2dp outline, full track/handle shape, 16dp unchecked thumb, 24dp checked thumb, 28dp pressed thumb, 16dp icon, 40dp state layer | same CSS px reference sizes; unchecked thumb with content uses 24px in AndroidX |

Values are **canonical** Android tokens/implementation; CSS geometry is
**translated**. A Checkbox contains box, check or mixed dash, state layer, and
focus indicator. Radio contains ring, selected dot, state layer, and focus
indicator. Switch contains track, outline, moving thumb, optional decorative
thumb icon, state layer centered on the thumb, and focus indicator.

AndroidX centers the thumb in a 32px track: unchecked center is 16px from
logical start, checked center 16px from logical end, a 20px center travel.
Unchecked 16px thumb has an 8px end inset; checked 24px has a 4px inset.
Pressed 28px changes the inset; use source positioning rather than an arbitrary
pill approximation. `placeRelative` and RTL drag reversal establish unchecked
at logical start, checked at logical end. Icons are consumer-supplied,
decorative, selected by mode, and do not alter the label.

State-layer geometry is visual feedback, not necessarily an interactive area.
Android recommends a 48dp touch target; WCAG 2.2 AA requires 24×24 CSS px or
the applicable spacing/other exception. The primitive must expose its actual
hit box and must not silently add overlapping invisible targets. An associated
label or parent layout can provide a larger nonoverlapping target. Confirm the
event hit geometry before implementation; do not equate CSS pixels with dp
hardware pixels. Zoom must enlarge rather than clip controls or focus.

## Color, states, and elevation

Use semantic Color roles; `×` indicates source alpha on that individual part,
never whole-control opacity. Transparent is absence of fill. Colors below are
**canonical source values**, with CSS compositing **translated**.

| Checkbox mode | Box / outline | Mark |
| --- | --- | --- |
| Unchecked | transparent / `onSurfaceVariant` | none |
| Checked or mixed | `primary` / no outline | `onPrimary`, check or dash |
| Disabled unchecked | transparent / `onSurface` × 0.38 | none |
| Disabled checked or mixed | `onSurface` × 0.38 | `surface` |

Generated unchecked hover/focus/pressed outlines use `onSurface`; selected
container and mark stay `primary` / `onPrimary`. AndroidX default colors do not
consume all generated transient color variants: this is a **provisional**
token-versus-renderer discrepancy. Error tokens exist but no error prop is
specified here; revisit separately before exposing one.

| Radio mode | Ring / dot |
| --- | --- |
| Unchecked | `onSurfaceVariant` |
| Checked | `primary` |
| Disabled, either | `onSurface` × 0.38 |

Generated unselected hover/focus/pressed icon roles are `onSurface`, selected
remain `primary`; public AndroidX default `RadioButtonColors` resolves only
enabled/selected, so transient icon changes versus default renderer remain
**provisional**.

| Switch mode | Track / outline | Thumb | Icon |
| --- | --- | --- | --- |
| Unchecked rest | `surfaceContainerHighest` / `outline` | `outline` | `surfaceContainerHighest` |
| Checked rest | `primary` / transparent | `onPrimary` | `onPrimaryContainer` |
| Unchecked hover/focus/pressed tokens | same track / `outline` | `onSurfaceVariant` | `surfaceContainerHighest` |
| Checked hover/focus/pressed tokens | `primary` / transparent | `primaryContainer` | `primary` |
| Disabled unchecked | `surfaceContainerHighest` × 0.12 / `onSurface` × 0.12 | `onSurface` × 0.38 | `surfaceContainerHighest` × 0.38 |
| Disabled checked | `onSurface` × 0.12 / transparent | `surface` × 1.0 | `onSurface` × 0.38 |

AndroidX composites disabled Switch parts over `surface` individually. Preserve
that source fact; web compositing and contrast are **provisional** pending
light/dark and forced-colors review. The generated `SelectedIconColor` is
explicitly marked outdated in AndroidX (b/588071802), and current public
`SwitchColors` defaults do not resolve per-interaction thumb/icon colors; do
not silently claim the state-token table is current renderer behavior. Both
conflicts are implementation gates.

All controls use elevation level0 for their baseline visible parts; do not
infer z-index, stacking, or tonal overlays. No component typography role is
assigned. Checkbox's 2dp component radius is not `cornerExtraSmall`; Radio is
circular and Switch uses the foundation `full` shape role.

## Interaction, focus, motion, and platform adaptations

Checked/mixed are persistent; hover, focus-visible, pressed and disabled are
transient. Resolve state-layer opacity from `materialStates` /
`resolveMaterialStateComposition`, once, with disabled > pressed > focus >
hover > rest. Gate hover by `(hover: hover) and (pointer: fine)`. Token files
do not establish all state-layer source colors: resolve per component against
the implementation before CSS; do not stack layers or infer colors from a
different control. Native disabled suppresses activation and feedback.

Checkbox and Switch generated tokens name `secondary` focus indicator color;
Radio's generated file supplies no focus-indicator color. None supplies a
complete cross-browser ring geometry. An independently visible external
`:focus-visible` indicator is required; concrete widths/colors are
**provisional** and must be contrast-tested against adjacent surfaces before
implementation. It must remain visible outside the clipped visual layer.
Forced-colors must retain native input, selection distinctions, visible
system-color boundaries, disabled affordance, and focus; suppress translucent
layers as needed and do not set `forced-color-adjust: none` without an
equivalent reviewed design.

Checkbox AndroidX draws check/mixed transitions using `DefaultSpatial` and box
effects using `FastEffects` / `DefaultEffects`; Radio uses `FastSpatial` for
dot and `DefaultEffects` for color; Switch uses `FastSpatial` for thumb travel
and sizing. AndroidX marks component-motion token lookup TODOs. These are
**canonical implementation associations**, not finalized component tokens.
The Motion foundation has no reviewed spring renderer: v1 snaps to final
states, with no invented timing, curve, or animation runtime. Reduced motion
must retain state and focus feedback. Current AndroidX Switch also supports
dragging; web drag, gesture thresholds, and pointer capture are **deferred**
pending a separately reviewed native-input interaction contract. Click, tap,
pen, and keyboard must work without it.

## Storybook and test plan

- Checkbox: checked, unchecked, mixed including disabled mixed, native and ARIA
  names, forms, required validity, keyboard, SSR/hydration and mixed timing.
- Radio: real same-name fieldset, selected/unselected, disabled selected,
  keyboard Arrow/Space, form submission, required validation and focus.
- Switch: both states and disabled states, optional icon combinations, label,
  form/required behavior, thumb/track states, RTL, and reduced motion.
- All: light/dark, state layers, visual/hit-area distinction, forced colors,
  zoom/reflow, pointer capabilities, focus, native input and `HTMLInputElement`
  ref, safe props, controlled callbacks and disabled suppression. Test correct
  actual accessible names rather than requiring ARIA when a label is present.
- Unit tests cover deterministic mappings and prop types. Playwright-backed
  stories cover actual native controls, labels, keyboard, focus and CSS; packed
  Next.js fixture tests SSR, hydration, declarations, and consumer client
  boundaries. Test Chromium first; do not claim other engines or AT combinations
  without running them. Preserve package smoke, budgets, CI and release gates.

## Implementation order and gates

1. Radio first: binary native semantics and no imperative mixed state; establish
   the input/visual boundary and form tests.
2. Binary Switch: independently validate track/thumb tokens, focus, semantics,
   icon and RTL; defer drag and animation.
3. Checkbox: binary primitive first; mixed support only after the explicit
   client/SSR and assistive-technology gate above is resolved.

Private sharing may include visually hidden input, focus and state-layer
plumbing after browser tests establish a common contract. Keep geometry,
colors, native input semantics, and state handling specific to each component.
Do not expose a generic selection-control abstraction.

Open issues: generated transient colors versus Compose defaults; outdated
Switch selected icon token; exact state-layer source colors and external focus
recipes; disabled compositing contrast; mixed-state hydration/AT; and real
touch-target composition. No new Expressive size tiers or shape vocabulary are
established by these pinned files; the current AndroidX motion and Switch drag
are documented above without claiming web parity.

[m-checkbox]: https://m3.material.io/components/checkbox/overview
[m-radio]: https://m3.material.io/components/radio-button/overview
[m-switch]: https://m3.material.io/components/switch/overview
[revision]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04
[checkbox]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Checkbox.kt
[radio]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/RadioButton.kt
[switch]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/Switch.kt
[checkbox-tokens]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/CheckboxTokens.kt
[radio-tokens]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/RadioButtonTokens.kt
[switch-tokens]: https://android.googlesource.com/platform/frameworks/support/+/90b86d803a0ab75e5c4c320fd855a5d4f1bc6b04/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/SwitchTokens.kt
[material-web]: https://github.com/material-components/material-web/tree/c05b4b23485c803f68ff31cde52506cea5cc555a
[html]: https://html.spec.whatwg.org/multipage/input.html#checkbox-state-(type=checkbox)
[label]: https://html.spec.whatwg.org/multipage/forms.html#the-label-element
[aria-checkbox]: https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/
[aria-radio]: https://www.w3.org/WAI/ARIA/apg/patterns/radio/
[aria-switch]: https://www.w3.org/WAI/ARIA/apg/patterns/switch/
[html-aria]: https://www.w3.org/TR/html-aria/
[target]: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
[focus]: https://www.w3.org/TR/selectors-4/#the-focus-visible-pseudo
[forced]: https://www.w3.org/TR/css-color-adjust-1/#forced-colors
[reduced]: https://www.w3.org/TR/mediaqueries-5/#prefers-reduced-motion
