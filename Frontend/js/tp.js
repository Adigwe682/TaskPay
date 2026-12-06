// Shared auth helpers for TaskPay pages
const TP = {
  token() {
    return localStorage.getItem("token");
  },
  user() {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  },
  requireAuth() {
    if (!this.token()) {
      window.location.href = "./login.html";
      return false;
    }
    return true;
  },
  requireAdmin() {
    const u = this.user();
    if (!this.token() || !u || u.role !== "admin") {
      window.location.href = "./login.html";
      return false;
    }
    return true;
  },
  logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "./login.html";
  },
  async api(path, options = {}) {
    const res = await fetch(API_URL + path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(this.token() ? { Authorization: "Bearer " + this.token() } : {}),
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({ success: false, message: "Network error" }));
    if (res.status === 401) {
      this.logout();
      throw new Error("Session expired");
    }
    if (!res.ok && !data.success) {
      throw new Error(data.message || "Request failed");
    }
    return data;
  },
  naira(kobo) {
    return "₦" + (Number(kobo || 0) / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 });
  },
  date(iso) {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
  },
  toast(msg, ok = true) {
    const el = document.getElementById("toast");
    if (!el) return alert(msg);
    el.textContent = msg;
    el.className =
      "fixed bottom-6 left-1/2 -translate-x-1/2 px-5 py-3 rounded-xl shadow-lg text-sm font-medium z-50 " +
      (ok ? "bg-emerald-600 text-white" : "bg-red-600 text-white");
    el.classList.remove("hidden");
    clearTimeout(window.__toastT);
    window.__toastT = setTimeout(() => el.classList.add("hidden"), 3200);
  },
};
