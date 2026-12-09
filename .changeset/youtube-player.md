---
'@thomasfosterau/components': minor
---

Add `YouTubePlayer`: a YouTube video on `youtube-nocookie.com`, behind `Embed`'s click-to-load facade, whose `paused`, `currentTime`, `volume`, `muted` and `playbackRate` bind both ways, with `duration`, `playerState` and `ready` to read and `onReady`, `onStateChange`, `onEnded` and `onError` callbacks. It speaks the IFrame Player API's message protocol itself, so no YouTube script runs in the page; it accepts messages only from its own iframe and origin, and sandboxes the iframe. `Embed` gains a `frame` snippet that renders the loaded content in place of its default iframe.
