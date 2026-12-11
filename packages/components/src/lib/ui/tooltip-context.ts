import { getContext, hasContext, setContext } from 'svelte';

const TOOLTIP_PROVIDER_KEY = Symbol.for('@thomasfosterau/components/tooltip-provider');

/** Mark that a `TooltipProvider` is above, so a `Tooltip` shares it instead of mounting its own. */
export function markTooltipProvider(): void {
  setContext(TOOLTIP_PROVIDER_KEY, true);
}

/** Whether a `TooltipProvider` is above. */
export function insideTooltipProvider(): boolean {
  return hasContext(TOOLTIP_PROVIDER_KEY) && getContext<boolean>(TOOLTIP_PROVIDER_KEY);
}
