// TaskPay API configuration — single source of truth for API URLs
// Local dev hits localhost:4100; production switches automatically
// to the Render API URL once deployed (no other file needs editing).
(function () {
  const host = window.location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1" || host === "";

  window.SERVER_URL = isLocal ? "http://localhost:4100" : "https://taskpay-qi5e.onrender.com";
  window.API_URL = window.SERVER_URL + "/api";
  window.AUTH_URL = window.API_URL + "/auth";
})();
