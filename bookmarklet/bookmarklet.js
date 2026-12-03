(function () {
  const GEMINI_MODEL = "gemini-3.5-flash-lite";
  const STORAGE_KEY = "conjuguemosTutorGeminiApiKey";
  const ROOT_ID = "conjuguemos-tutor-bookmarklet";

  const existing = document.getElementById(ROOT_ID);
  if (existing) {
    existing.remove();
    return;
  }

  const style = document.createElement("style");
  style.textContent = `
    #${ROOT_ID} {
      all: initial;
      position: fixed;
      z-index: 2147483647;
      right: 18px;
      bottom: 18px;
      width: min(360px, calc(100vw - 36px));
      max-height: calc(100vh - 36px);
      overflow: auto;
      box-sizing: border-box;
      padding: 16px;
      border: 1px solid #dce1ec;
      border-radius: 14px;
      background: #fff;
      color: #17233b;
      box-shadow: 0 18px 50px rgba(23, 35, 59, 0.22);
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
      font-size: 14px;
    }
    #${ROOT_ID} * { box-sizing: border-box; }
    #${ROOT_ID} h1 { margin: 0 0 5px; font-size: 20px; letter-spacing: -0.03em; }
    #${ROOT_ID} p { margin: 0 0 12px; color: #68748a; line-height: 1.45; }
    #${ROOT_ID} label { display: block; margin-bottom: 6px; font-size: 12px; font-weight: 700; }
    #${ROOT_ID} .ct-row { display: flex; gap: 7px; }
    #${ROOT_ID} input {
      min-width: 0; flex: 1; padding: 9px 10px; border: 1px solid #dce1ec;
      border-radius: 8px; background: #fff; color: #17233b; font: inherit; font-size: 12px;
    }
    #${ROOT_ID} button {
      border: 0; border-radius: 8px; cursor: pointer; font: inherit;
      font-size: 12px; font-weight: 700;
    }
    #${ROOT_ID} button:disabled { cursor: wait; opacity: 0.6; }
    #${ROOT_ID} .ct-save { padding: 9px 11px; background: #e9eaff; color: #4147b5; }
    #${ROOT_ID} .ct-primary { width: 100%; margin-top: 12px; padding: 11px; background: #5559cf; color: #fff; }
    #${ROOT_ID} .ct-secondary { width: 100%; margin-top: 8px; padding: 10px; background: #eef0f7; color: #4147b5; }
    #${ROOT_ID} .ct-close {
      float: right; width: 28px; height: 28px; margin: -4px -4px 0 8px;
      background: transparent; color: #68748a; font-size: 18px;
    }
    #${ROOT_ID} #ct-status { min-height: 17px; margin: 10px 0 0; color: #9b3b37; font-size: 11px; }
    #${ROOT_ID} #ct-status[data-kind="info"] { color: #56647c; }
    #${ROOT_ID} #ct-result { margin-top: 8px; padding: 12px; border: 1px solid #e1e4f2; border-radius: 9px; }
    #${ROOT_ID} #ct-result h2 { margin: 0 0 7px; font-size: 12px; }
    #${ROOT_ID} #ct-result-text { margin: 0; color: #17233b; white-space: pre-wrap; font-size: 12px; }
  `;

  const root = document.createElement("div");
  root.id = ROOT_ID;
  root.innerHTML = `
    <button class="ct-close" type="button" aria-label="Close tutor" id="ct-close">×</button>
    <h1>Conjuguemos Tutor</h1>
    <p>Get help with the exercise currently on this page.</p>
    <label for="ct-api-key">Gemini API key</label>
    <div class="ct-row">
      <input id="ct-api-key" type="password" autocomplete="off" placeholder="Paste your API key">
      <button class="ct-save" id="ct-save" type="button">Save</button>
    </div>
    <button class="ct-primary" id="ct-answer" type="button">Show answer + explanation</button>
    <button class="ct-secondary" id="ct-hint" type="button">Give me a hint</button>
    <div id="ct-status" role="status" aria-live="polite"></div>
    <section id="ct-result" hidden>
      <h2 id="ct-result-title"></h2>
      <p id="ct-result-text"></p>
    </section>
  `;

  document.head.appendChild(style);
  document.body.appendChild(root);

  const apiKeyInput = root.querySelector("#ct-api-key");
  const status = root.querySelector("#ct-status");
  const result = root.querySelector("#ct-result");
  const resultTitle = root.querySelector("#ct-result-title");
  const resultText = root.querySelector("#ct-result-text");
  const answerButton = root.querySelector("#ct-answer");
  const hintButton = root.querySelector("#ct-hint");

  try {
    apiKeyInput.value = localStorage.getItem(STORAGE_KEY) || "";
  } catch (_) {}

  root.querySelector("#ct-close").addEventListener("click", () => {
    root.remove();
    style.remove();
  });

  root.querySelector("#ct-save").addEventListener("click", async () => {
    const apiKey = apiKeyInput.value.trim();
    if (!apiKey) {
      showError("Enter a Gemini API key before saving.");
      return;
    }

    const saveButton = root.querySelector("#ct-save");
    saveButton.disabled = true;
    status.dataset.kind = "info";
    status.textContent = "Checking API key…";

    try {
      const validation = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models",
        {
          headers: { "x-goog-api-key": apiKey }
        }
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

      localStorage.setItem(STORAGE_KEY, apiKey);
      status.dataset.kind = "info";
      status.textContent = "API key verified and saved in this browser.";
    } catch (error) {
      showError(error.message);
    } finally {
      saveButton.disabled = false;
    }
  });

  answerButton.addEventListener("click", () => requestTutorHelp("answer"));
  hintButton.addEventListener("click", () => requestTutorHelp("hint"));

  async function requestTutorHelp(mode) {
    const apiKey = apiKeyInput.value.trim();
    if (!apiKey) {
      showError("Enter and save your Gemini API key first.");
      apiKeyInput.focus();
      return;
    }

    setBusy(true);
    status.dataset.kind = "info";
    status.textContent = "Reading the exercise and asking Gemini…";
    result.hidden = true;

    try {
      localStorage.setItem(STORAGE_KEY, apiKey);

      const selection = window.getSelection && window.getSelection().toString().trim();
      const pageText = document.body.innerText
        .replace(/\n{3,}/g, "\n\n")
        .trim()
        .slice(0, 12000);
      const exerciseText = selection || pageText;
      if (!exerciseText) throw new Error("No visible page text was found.");

      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/" +
          GEMINI_MODEL +
          ":generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: getPrompt(mode) + "\n\nExercise text:\n" + exerciseText
              }]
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
      if (!text) throw new Error("Gemini didn't return a text response.");

      resultTitle.textContent = mode === "answer" ? "Answer + explanation" : "Hint";
      resultText.textContent = text;
      result.hidden = false;
      status.textContent = "";
    } catch (error) {
      showError("Couldn't get tutor help: " + error.message);
    } finally {
      setBusy(false);
    }
  }

  function getPrompt(mode) {
    const responseStyle = mode === "hint"
      ? "Give one brief, useful hint that helps the student work it out, but do not reveal the completed answer."
      : "Give the most likely answer and briefly explain the grammatical reasoning.";

    return [
      "You are a patient Spanish conjugation tutor helping with a Conjuguemos exercise.",
      "Use only the visible exercise text provided below. If the prompt or relevant context is unclear, say what is unclear instead of guessing.",
      responseStyle,
      "Keep the response concise, in English, and include Spanish accents where appropriate."
    ].join(" ");
  }

  function setBusy(isBusy) {
    answerButton.disabled = isBusy;
    hintButton.disabled = isBusy;
    root.querySelector("#ct-save").disabled = isBusy;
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
      return "API key permission denied. Enable the Generative Language API and remove restrictions that block this page.";
    }
    return message || "Gemini returned HTTP " + statusCode + ".";
  }

  function modelIsAvailable(payload) {
    return (payload.models || []).some((model) =>
      model.name === "models/" + GEMINI_MODEL &&
      (model.supportedGenerationMethods || []).includes("generateContent")
    );
  }
})();
