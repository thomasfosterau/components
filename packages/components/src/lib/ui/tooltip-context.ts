import { typedContext } from '../typed-context.ts';

const [getProvider, setProvider] = typedContext<true>();

/** Mark that a `TooltipProvider` is above, so a `Tooltip` shares it instead of mounting its own. */
export function markTooltipProvider(): void {
  setProvider(true);
}

/** Whether a `TooltipProvider` is above. */
export function insideTooltipProvider(): boolean {
  return getProvider() ?? false;
}
