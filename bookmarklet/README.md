# Conjuguemos Tutor Bookmarklet

A browser bookmarklet version of the Conjuguemos Tutor. It adds a small tutor panel to the current Conjuguemos page and sends the visible page text or selected text to Gemini.

## Requirements

- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
- A browser that allows JavaScript bookmarklets

## Install

1. Open `index.html` locally or serve this folder from a web server.
2. Drag the **Conjuguemos Tutor** link onto the browser bookmarks bar.
3. Open a Conjuguemos exercise.
4. Click the bookmarklet.
5. Enter and save your Gemini API key in the panel. Saving checks that Google accepts the key and lists the configured model before storing it.
6. Choose **Give me a hint** or **Show answer + explanation**.

To remove the panel, click its close button or run the bookmarklet again.

## Accuracy

Select the relevant exercise text before clicking the tutor buttons if the full page text is too long or includes unrelated content. The bookmarklet prefers selected text and otherwise sends up to 12,000 characters of the page's visible text.

This version does not capture a screenshot. If the exercise uses text embedded inside an image or canvas, it may not be readable.

## API key and privacy

The API key is stored in the page origin's `localStorage` and sent directly to Google's Gemini API with tutor requests. The visible page text or selection is also sent to Gemini. This project has no separate backend.

If Google returns HTTP 404, the key may be valid while the requested model or endpoint is unavailable to that key. Check the exact error details and model access in Google AI Studio.
