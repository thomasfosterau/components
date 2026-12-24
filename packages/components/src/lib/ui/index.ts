/**
 * ui — buttons, badges, surfaces and small interactive affordances.
 *
 * The family every other family builds on: `Alert` is what a form's errors
 * surface in, `Card` is the surface a section is drawn on, `Button` is what
 * a dialog's actions are. Import from the package barrel rather than from
 * here — this file is the family's own index, and the public surface is
 * `src/lib/index.ts`.
 *
 * One convention worth stating once: every optional prop in this family is
 * declared `T | undefined`, not bare `T`. The workspace compiles with
 * `exactOptionalPropertyTypes`, under which `prop?: T` rejects an explicitly
 * passed `undefined` — so a caller forwarding its own optional prop
 * (`<Button {tone}>` where `tone?: Tone`) would not compile. Widening the
 * declaration is what makes these primitives composable by the other
 * families.
 *
 * @module
 */

export { default as ActionChip } from './ActionChip.svelte';
export { default as Accordion } from './Accordion.svelte';
export { default as AccordionItem } from './AccordionItem.svelte';
export { default as Alert } from './Alert.svelte';
export { default as Avatar, type AvatarStatus } from './Avatar.svelte';
export { default as AvatarGroup } from './AvatarGroup.svelte';
export { default as Badge } from './Badge.svelte';
export { default as Button } from './Button.svelte';
export { default as DirectionProvider } from './DirectionProvider.svelte';
export { default as ButtonGroup } from './ButtonGroup.svelte';
export { default as Card } from './Card.svelte';
export { default as Chip } from './Chip.svelte';
export { default as ChipGroup } from './ChipGroup.svelte';
export { default as CodeBlock } from './CodeBlock.svelte';
export { default as ConfirmButton } from './ConfirmButton.svelte';
export { default as CopyButton } from './CopyButton.svelte';
export { default as Disclosure } from './Disclosure.svelte';
export { default as Divider } from './Divider.svelte';
export { default as DropdownMenu } from './DropdownMenu.svelte';
export { default as EmptyState } from './EmptyState.svelte';
export { default as ExternalLink } from './ExternalLink.svelte';
export { default as FloatingPanel } from './FloatingPanel.svelte';
export { default as PanelWorkspace } from './PanelWorkspace.svelte';
export { default as FabMenu } from './FabMenu.svelte';
export { default as FloatingActionButton } from './FloatingActionButton.svelte';
export { default as Heading } from './Heading.svelte';
export { default as ExpandableText } from './ExpandableText.svelte';
export { default as IconButton } from './IconButton.svelte';
export { default as IconLabel } from './IconLabel.svelte';
export { default as Indicator } from './Indicator.svelte';
export { default as Link } from './Link.svelte';
export { default as LinkButton } from './LinkButton.svelte';
export { default as LinkCard } from './LinkCard.svelte';
export { default as LinkPreview } from './LinkPreview.svelte';
export { default as Menu } from './Menu.svelte';
export {
  default as Overflow,
  type OverflowEntry,
  type OverflowItemAttributes,
} from './Overflow.svelte';
export type { CollapseFrom } from './overflow.ts';
export { default as MenuCheckboxItem } from './MenuCheckboxItem.svelte';
export { default as MenuGroup } from './MenuGroup.svelte';
export { default as MenuItem } from './MenuItem.svelte';
export { default as MenuRadioGroup } from './MenuRadioGroup.svelte';
export { default as MenuRadioItem } from './MenuRadioItem.svelte';
export { default as MenuSeparator } from './MenuSeparator.svelte';
export { default as MenuSub } from './MenuSub.svelte';
export { default as Popover } from './Popover.svelte';
export { default as PopoutWindow } from './PopoutWindow.svelte';
export type { PopoutMode } from './popout.ts';
export { default as ShareButton } from './ShareButton.svelte';
export { default as Skeleton } from './Skeleton.svelte';
export { default as Spinner } from './Spinner.svelte';
export { default as SplitButton } from './SplitButton.svelte';
export { default as Stack } from './Stack.svelte';
export { default as StatusDot } from './StatusDot.svelte';
export { default as Swap } from './Swap.svelte';
export { default as ThemeToggle } from './ThemeToggle.svelte';
export { default as LanguageSwitcher } from './LanguageSwitcher.svelte';
export { languageEndonyms } from './language-names.ts';
export { default as ToggleButton } from './ToggleButton.svelte';
export { default as ToggleGroup } from './ToggleGroup.svelte';
export { default as Toolbar } from './Toolbar.svelte';
export { default as ToolbarButton } from './ToolbarButton.svelte';
export { default as ToolbarInput } from './ToolbarInput.svelte';
export { default as ToolbarLink } from './ToolbarLink.svelte';
export { default as ToolbarSeparator } from './ToolbarSeparator.svelte';
export { default as ToolbarToggleGroup } from './ToolbarToggleGroup.svelte';
export { default as Tooltip } from './Tooltip.svelte';
export { default as TooltipProvider } from './TooltipProvider.svelte';
export { default as Truncate } from './Truncate.svelte';
export { default as VisuallyHidden } from './VisuallyHidden.svelte';
export { default as Watermark } from './Watermark.svelte';

export * from './colour-token.ts';
export type { FabMenuItem, FabPosition, FabSize } from './fab.ts';
export {
  isTextField,
  keyboardInset,
  keyboardStep,
  initialKeyboardState,
  KEYBOARD_MIN_PX,
  type KeyboardSample,
  type KeyboardState,
} from './keyboard-inset.ts';
export {
  positioned,
  positionArea,
  positionFallbacks,
  sideOf,
  type PopupAlign,
  type PopupSide,
  type PositionedOptions,
} from './positioned.ts';
export { navigationArrows } from './navigation-keys.ts';
export * from './menu-context.ts';
export * from './slug.ts';
export * from './truncate.ts';
export { initialsOf } from './avatar.ts';
export * from './tones.ts';
export type { ToggleGroupItem } from './toggle-classes.ts';
export type { PanelPlace, PanelRect, PanelSize, PanelStage } from './floating-panel.ts';
