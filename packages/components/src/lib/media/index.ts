/**
 * media — images, video and figures. See the package README for the family
 * reference.
 *
 * @module
 */

export { default as Image } from './Image.svelte';
export { default as Video } from './Video.svelte';
export { default as AudioPlayer, type AudioSource } from './AudioPlayer.svelte';
export { clampTime, formatClock, spokenTime } from './audio-time.ts';
export { default as Figure } from './Figure.svelte';
export { default as MockupBrowser } from './MockupBrowser.svelte';
export { default as MockupPhone } from './MockupPhone.svelte';
export { default as MockupWindow } from './MockupWindow.svelte';
export { default as Carousel } from './Carousel.svelte';
export { default as Embed } from './Embed.svelte';
export type { EmbedConsent } from './Embed.svelte';
export {
  embedSource,
  type EmbedProvider,
  type EmbedSource,
  type EmbedSourceOptions,
} from './embed-providers.ts';
export { default as YouTubePlayer } from './YouTubePlayer.svelte';
export type { YouTubePlayerError, YouTubePlayerState } from './youtube-player.ts';
export { default as ImageCompare } from './ImageCompare.svelte';
export { default as Lightbox, type LightboxImage } from './Lightbox.svelte';
export {
  imageDimensions,
  ImageDimensionsUnavailable,
  type ImageDimensions,
} from './image-dimensions.ts';
export { placeholderStyle, type ImagePhase, type ImagePlaceholder } from './image-placeholder.ts';
export {
  rgbaToDataUrl,
  thumbHashAspectRatio,
  thumbHashAverage,
  thumbHashBytes,
  thumbHashPlaceholder,
  thumbHashToRgba,
  type ThumbHashColour,
} from './thumbhash.ts';
