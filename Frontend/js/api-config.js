// TaskPay API configuration — single source of truth for API URLs
(function () {
  const host = window.location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1" || host === "";

  // Production: set your Render URL here after first deploy
  window.SERVER_URL = isLocal ? "http://localhost:4100" : "https://taskpay-api.onrender.com";
  window.API_URL = window.SERVER_URL + "/api";
  window.AUTH_URL = window.API_URL + "/auth";
})();
