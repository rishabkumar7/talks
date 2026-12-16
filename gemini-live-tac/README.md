# Gemini Live + Twilio TAC web slides

This is a build-free HTML presentation for a 25-minute technical talk about the demo in this
repository.

## Present locally

From the repository root:

```bash
uv run python -m http.server 4173 --bind 127.0.0.1 --directory web-slides
```

Then open:

```text
http://127.0.0.1:4173/
```

## Controls

- Right arrow, down arrow, Space, Page Down, or Enter: reveal the next item or advance.
- Left arrow, up arrow, Page Up, or Backspace: hide the previous item or go back.
- `P`: open a separate presenter view with current slide, next slide, notes, and timer.
- `N`: show speaker notes over the audience view.
- `O`: slide overview.
- `F`: fullscreen.
- `H` or `?`: keyboard help.
- Home or End: first or last slide.

The URL hash tracks the active slide, so a direct link such as `#/6` opens slide 6. Browser print
uses a 16:9 page size and reveals every fragment.

## Presenter view

Press `P` from the deck. Keep the original audience window on the projector and move the new
presenter window to your laptop display. Navigation works in either window and stays synchronized.
The presenter view includes the current slide, next-slide preview, speaker notes, planned timing,
an elapsed timer, and Back/Next controls.

If the browser blocks the new window, allow pop-ups for `127.0.0.1` and press `P` again. Serving
the deck over `http://127.0.0.1:4173/` is more reliable than opening the HTML file directly.
