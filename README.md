# Gremlin

A speaking game to practise clarity, charisma and intention.

- You get a **topic** and **30 seconds** to talk about it.
- **+1** per word, **+10** for saying the bonus word on screen (a new one every 5 seconds),
  **−10** per forbidden word, **−3** per filler word ("um", "like", "you know"…).
- After each round you get your words per minute, bonus hits, forbidden slips, fillers and coach notes.
  Scores are saved in your browser.

## How to play

It's a single file with nothing to install.

1. Open `index.html` in **Chrome, Edge or Safari**, which have built-in speech recognition.
2. Click **Start round** and allow the microphone.

If the browser asks for the mic every time when opened as a file, serve it locally instead:

```
python3 -m http.server 8000
```

then open http://localhost:8000.

In Firefox, or without a mic, tick **Type instead of speaking**.

Add or edit topics in the `TOPICS` list near the top of the `<script>` in `index.html`.
