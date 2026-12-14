# DreamKit Demo · Night Library

A Dreamcapcha-style reading site that shows DreamKit page effects playing inside real stories, plus a writer's tool for placing them.

- `index.html`: the library, with shelves for each genre (Horror, Romance, Fantasy, Sci-fi, Thriller, Action, Drama, Comedy, Any genre)
- `read.html`: the reader. An effect plays when the reader reaches its marked line.
- `write.html`: the writer's tool. Tap a paragraph, choose **Add effect**, pick the effect and its options, then use **Preview**.
- `dreamkit/engine.js`: the engine. It places markers, watches scrolling, plays one effect at a time, and shows a replay chip.
- `dreamkit/effects/`: all 45 effects, one file each
- `stories/`: 25 stories, each with its effect placements (`after` is the line an effect fires at; `until` is an optional end line). Among The Dead is from Dreamcapcha; the rest are samples written for the demo.
- `assets/`: book covers

## Run it

It is a static site with no build step. Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

To host it on GitHub Pages, turn on Pages for this repo and point it at the main branch's root folder.

## Using the engine in an app

```js
DK.mount({
  scroller: scrollEl,          // the element that scrolls
  article:  textEl,            // the element holding the chapter text
  effects:  [{ effect: 'slash', after: 'impossible speed.' }],
});

DK.unmount();                  // stops any effect and puts the page back as it was
```

Other `DK.mount()` options:
- `readingPace` (ms per word): if a page opens with an effect's line already on screen, wait about as long as it takes to read up to it. For page-by-page readers, ~240.
- `layers`: the element effect layers go in (default `document.body`). Use the app's stacking wrapper so effects sit above the text and under your own bars.
- `ui`: `{ chip, chipLabel, replay }` elements for the Replay chip.

`DK.load(['slash', 'eyes'])` loads only the effect files a page needs. `DK.busy` is true while an effect plays, and the window gets a `dreamkit:busy` event each time that changes.

`DK.unmount()` stops whatever is playing, clears the queue, disconnects the scroll watcher and listeners, removes the markers and every layer an effect added (in the page and on the body), and restores the scroll element's classes and inline styles. Calling `DK.mount()` again unmounts the previous chapter first. `DK.mounted` tells you whether it's attached.

In React or Next.js, mount it in an effect and return the unmount, so changing chapters or leaving the reader cleans up:

```jsx
useEffect(() => {
  DK.mount({ scroller: scrollRef.current, article: textRef.current, effects: page.fxEffect || [] });
  return () => DK.unmount();
}, [page.id]);
```

Effects that change the story text when they're set up (for example Gold wrapping its words) have a `destroy()` step that the engine calls on unmount.

## Notes

- Clue highlight, Impact frame, Typewriter, Record scratch, Text pratfall and Reader choice need a word or block marked in the story text (see their stories in `stories/`). For now the writer's tool can't add those marks.
- Writer drafts are saved in the browser's local storage.
