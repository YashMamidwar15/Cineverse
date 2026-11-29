/* ============================================================
   CineVerse — Login & Registration Page Handlers
   ============================================================ */

(function () {
  function getSafeRedirectUrl(defaultUrl) {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    if (next && next.startsWith("/") && !next.startsWith("//")) {
      return next;
    }
    return defaultUrl;
  }

  function showFormError(el, msg) {
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
  }

  function clearFormError(el) {
    if (!el) return;
    el.textContent = "";
    el.classList.remove("show");
  }

  async function initLoginPage() {
    const existing = await CineAuth.initAuth();
    if (existing) {
      window.location.href = getSafeRedirectUrl("/pages/profile.html");
      return;
    }

    const form = document.getElementById("loginForm");
    const errorEl = document.getElementById("loginError");
    const emailInput = document.getElementById("loginEmail");
    const passInput = document.getElementById("loginPassword");

    document.getElementById("fillDemoUser")?.addEventListener("click", () => {
      emailInput.value = "rohan@email.com";
      passInput.value = "test123";
    });

    document.getElementById("fillDemoAdmin")?.addEventListener("click", () => {
      emailInput.value = "admin@cineverse.com";
      passInput.value = "admin123";
    });

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFormError(errorEl);

      const email = emailInput.value.trim();
      const password = passInput.value;
      if (!email || !password) {
        showFormError(errorEl, "Please enter both email and password.");
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = "Signing in...";

      try {
        const data = await CineAPI.apiRequest("/api/auth/login", {
          method: "POST",
          body: { email, password }
        });
        CineAuth.setUserState(data.user);
        CineAPI.showToast(`Welcome back, ${data.user.name.split(" ")[0]}!`, "success");
        const fallback = data.user.role === "admin" ? "/pages/admin.html" : "/pages/profile.html";
        setTimeout(() => {
          window.location.href = getSafeRedirectUrl(fallback);
        }, 350);
      } catch (err) {
        showFormError(errorEl, err.message || "Sign in failed.");
        submitBtn.disabled = false;
        submitBtn.textContent = "Sign In";
      }
    });
  }

  async function initRegisterPage() {
    const existing = await CineAuth.initAuth();
    if (existing) {
      window.location.href = "/pages/profile.html";
      return;
    }

    const form = document.getElementById("registerForm");
    const errorEl = document.getElementById("registerError");

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFormError(errorEl);

      const name = document.getElementById("regName").value.trim();
      const email = document.getElementById("regEmail").value.trim();
      const password = document.getElementById("regPassword").value;
      const city = document.getElementById("regCity").value;
      const phone = document.getElementById("regPhone").value.trim();

      if (name.length < 2) {
        showFormError(errorEl, "Please enter your full name (at least 2 characters).");
        return;
      }
      if (password.length < 6) {
        showFormError(errorEl, "Password must be at least 6 characters.");
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = "Creating account...";

      try {
        const data = await CineAPI.apiRequest("/api/auth/register", {
          method: "POST",
          body: { name, email, password, city, phone }
        });
        CineAuth.setUserState(data.user);
        CineAPI.showToast(`Welcome to CineVerse, ${data.user.name.split(" ")[0]}!`, "success");
        setTimeout(() => {
          window.location.href = getSafeRedirectUrl("/pages/profile.html");
        }, 350);
      } catch (err) {
        showFormError(errorEl, err.message || "Registration failed.");
        submitBtn.disabled = false;
        submitBtn.textContent = "Create Account";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "login") initLoginPage();
    if (document.body.dataset.page === "register") initRegisterPage();
  });
})();
