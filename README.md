# Kubera Honda voice survey demo

Try the [Tamil and English feedback survey](https://sabarivel267.github.io/kubera-honda/) in Chrome. Choose **Tap or type** for manual answers or **Start voice test** for hands-free input. Voice settings include recorded Tamil prompts and a text-only option. Device voices and speech recognition vary by browser.

Use sample answers only. There is no outbound dialing or shared database. Each browser stores its own test responses. Anyone using the same browser profile may see them. Microphone input and synthesized text may be processed by browser speech services.

Use **Responses → Export Excel** to save a copy before clearing browser data or leaving private browsing. **Delete test history** removes the displayed demo results from this browser.

## Trying the Tamil voice

The default voice uses short, prerecorded AI prompts in spoken Tamil. Open **Script** and choose **Listen** to check any question. You can adjust playback speed in **Voice settings**.

Tap **Mic** or choose an answer to interrupt a prompt. In hands-free mode, wait for **Listening** and say your answer. After consent, say “next” or “அடுத்து” to skip a question. The short and extended paths contain about 21 and 32 seconds of speech respectively, excluding answer time.

## Running locally

From this folder run `python -m http.server 8000 --bind 127.0.0.1` and open http://localhost:8000/. GitHub Pages serves the root of the main branch.
