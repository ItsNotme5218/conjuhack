# Conjuguemos Tutor

A Chrome extension that captures the current tab after you request help and asks Gemini for either a hint or an answer with a short explanation.

## Install

1. Get a Gemini API key from Google AI Studio.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Choose **Load unpacked** and select this `extension` folder.
4. Open a Conjuguemos exercise, click the extension, enter and save your API key.
5. Choose **Give me a hint** or **Show answer + explanation**.

The API key is stored in Chrome's local extension storage and sent to Google's Gemini API when you request help. The extension takes and sends a screenshot only when one of the tutor buttons is pressed.
