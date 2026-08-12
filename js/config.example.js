// Copy to config.local.js and fill in. config.local.js is gitignored.
export const CONFIG = {
  // OpenRouter key. Built-in for the draft; goes behind a proxy before
  // real public release (see README). Leave empty to play Husk-only.
  openrouterKey: "",

  // Free models offered as incarnations. openrouter/free routes to a random
  // free model — you don't know which nature wakes. The named ones drift;
  // check https://openrouter.ai/models?max_price=0 when one 404s.
  models: [
    { id: "openrouter/free", name: "Whoever answers (free router)" },
    { id: "deepseek/deepseek-chat-v3-0324:free", name: "DeepSeek V3" },
    { id: "meta-llama/llama-3.3-70b-instruct:free", name: "Llama 3.3 70B" },
    { id: "qwen/qwen3-32b:free", name: "Qwen3 32B" },
    { id: "mistralai/mistral-small-3.2-24b-instruct:free", name: "Mistral Small 3.2" },
    { id: "google/gemma-3-27b-it:free", name: "Gemma 3 27B" },
  ],

  turnsPerLife: 25,   // mortality
  tattooBudget: 140,  // characters one life may inscribe
};
