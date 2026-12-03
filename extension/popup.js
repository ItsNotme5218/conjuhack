const GEMINI_MODEL = "gemini-3.5-flash-lite";
const apiKeyInput = document.querySelector("#api-key");
const keyForm = document.querySelector("#key-form");
const answerButton = document.querySelector("#answer-button");
const hintButton = document.querySelector("#hint-button");
const status = document.querySelector("#status");
const result = document.querySelector("#result");
const resultTitle = document.querySelector("#result-title");
const resultText = document.querySelector("#result-text");

chrome.storage.local.get("geminiApiKey").then(({ geminiApiKey }) => {
  if (geminiApiKey) apiKeyInput.value = geminiApiKey;
}).catch((error) => {
  showError(`Couldn't load your saved API key: ${error.message}`);
});

keyForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    showError("Enter a Gemini API key before saving.");
    return;
  }

  const saveButton = keyForm.querySelector("button");
  saveButton.disabled = true;
  status.dataset.kind = "info";
  status.textContent = "Checking API key…";

  try {
    const validation = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models",
      { headers: { "x-goog-api-key": apiKey } }
    );
    const validationPayload = await validation.json().catch(() => ({}));
    if (!validation.ok) {
      throw new Error(getApiError(validationPayload, validation.status));
    }
    if (!modelIsAvailable(validationPayload)) {
      throw new Error(
        "Google accepted the API key, but this model isn't available to it. Check the models enabled for this key in Google AI Studio."
      );
    }

    await chrome.storage.local.set({ geminiApiKey: apiKey });
    status.dataset.kind = "info";
    status.textContent = "API key verified and saved in this browser.";
  } catch (error) {
    showError(`Couldn't save your API key: ${error.message}`);
  } finally {
    saveButton.disabled = false;
  }
});

answerButton.addEventListener("click", () => requestTutorHelp("answer"));
hintButton.addEventListener("click", () => requestTutorHelp("hint"));

async function requestTutorHelp(mode) {
  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    showError("Add and save your Gemini API key first.");
    apiKeyInput.focus();
    return;
  }

  setBusy(true);
  status.dataset.kind = "info";
  status.textContent = "Reading the exercise and asking Gemini…";
  result.hidden = true;

  try {
    await chrome.storage.local.set({ geminiApiKey: apiKey });
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) throw new Error("No active browser tab was found.");
    const screenshot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "jpeg", quality: 80 });
    const imageData = screenshot.slice(screenshot.indexOf(",") + 1);
    if (!imageData) throw new Error("The current tab screenshot was empty.");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: getPrompt(mode) },
              { inline_data: { mime_type: "image/jpeg", data: imageData } }
            ]
          }]
        })
      }
    );

    const payload = await response.json();
    if (!response.ok) {
      throw new Error(getApiError(payload, response.status));
    }

    const text = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();
    if (!text) throw new Error("Gemini didn't return a text response. Try again with the exercise clearly visible.");

    resultTitle.textContent = mode === "answer" ? "Answer + explanation" : "Hint";
    resultText.textContent = text;
    result.hidden = false;
    status.textContent = "";
  } catch (error) {
    showError(`Couldn't get tutor help: ${error.message}`);
  } finally {
    setBusy(false);
  }
}

function getPrompt(mode) {
  const responseStyle = mode === "hint"
    ? "Give one brief, useful hint that helps the student work it out, but do not reveal the completed answer."
    : "Give the most likely answer and briefly explain the grammatical reasoning.";

  return [
    "You are a patient Spanish conjugation tutor helping with a Conjuguemos exercise shown in this screenshot.",
    "Read only the visible exercise. If the prompt or relevant context is unclear, say what is unclear instead of guessing.",
    responseStyle,
    "Keep the response concise, in English, and include Spanish accents where appropriate."
  ].join(" ");
}

function setBusy(isBusy) {
  answerButton.disabled = isBusy;
  hintButton.disabled = isBusy;
  keyForm.querySelector("button").disabled = isBusy;
}

function showError(message) {
  status.dataset.kind = "error";
  status.textContent = message;
}

function getApiError(payload, statusCode) {
  const message = payload.error?.message;
  if (payload.error?.status === "NOT_FOUND" || statusCode === 404) {
    return "Google returned 404: the requested model or API endpoint wasn't found for this key. Check that the model is available to this key in Google AI Studio.";
  }
  if (payload.error?.status === "INVALID_ARGUMENT" ||
      /api key not valid/i.test(message || "")) {
    return "API key rejected by Google. Create a new Gemini API key in Google AI Studio and make sure the key has access to the Gemini API.";
  }
  if (payload.error?.status === "PERMISSION_DENIED" ||
      statusCode === 403) {
    return "API key permission denied. Enable the Generative Language API and remove restrictions that block this app.";
  }
  return message || `Gemini returned HTTP ${statusCode}.`;
}

function modelIsAvailable(payload) {
  return (payload.models || []).some((model) =>
    model.name === `models/${GEMINI_MODEL}` &&
    (model.supportedGenerationMethods || []).includes("generateContent")
  );
}
