# Conjuguemos Tutor

A Chrome extension that uses Gemini to help with Spanish conjugation exercises on Conjuguemos. It can provide a hint without revealing the answer, or suggest an answer with a brief explanation.

## Requirements

- Google Chrome or a Chromium-based browser with Manifest V3 extension support
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select this repository's `extension` folder.
5. Open a Conjuguemos exercise and click the **Conjuguemos Tutor** extension icon.
6. Enter your Gemini API key and click **Save**.

## Use

- Click **Give me a hint** for a short clue that does not reveal the completed answer.
- Click **Show answer + explanation** for a likely answer and brief grammatical reasoning.

The extension takes a screenshot of the current tab only when you press one of these buttons. Keep the exercise visible and readable for the best results. If the prompt is unclear, Gemini is instructed to say so rather than guess.

## API key and privacy

The API key is stored in Chrome's local extension storage and sent directly to Google's Gemini API when you request help. The screenshot is also sent to Gemini for analysis. This project has no separate backend and does not send screenshots or API keys anywhere else.

## Project layout

- `extension/manifest.json` — extension permissions and popup configuration
- `extension/popup.html`, `extension/popup.css` — popup interface
- `extension/popup.js` — screenshot capture and Gemini API request
- `extension/README.md` — concise extension installation instructions
