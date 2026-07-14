(function () {
  // Already logged in? go straight to dashboard.
  if (getToken()) {
    location.href = "dashboard.html";
    return;
  }

  let mode = "login"; // or "register"

  const form = document.getElementById("authForm");
  const nameField = document.getElementById("nameField");
  const nameInput = document.getElementById("name");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const submitBtn = document.getElementById("submitBtn");
  const formTitle = document.getElementById("formTitle");
  const formSub = document.getElementById("formSub");
  const switchText = document.getElementById("switchText");
  const switchBtn = document.getElementById("switchBtn");
  const alertBox = document.getElementById("alertBox");

  function renderMode() {
    const isLogin = mode === "login";
    nameField.style.display = isLogin ? "none" : "block";
    nameInput.required = !isLogin;
    formTitle.textContent = isLogin ? "Welcome back" : "Plot your course";
    formSub.textContent = isLogin
      ? "Log in to continue your course."
      : "Create an account to start planning.";
    submitBtn.textContent = isLogin ? "Log in" : "Create account";
    switchText.textContent = isLogin ? "New to Compass?" : "Already have an account?";
    switchBtn.textContent = isLogin ? "Create an account" : "Log in instead";
    alertBox.innerHTML = "";
  }

  switchBtn.addEventListener("click", () => {
    mode = mode === "login" ? "register" : "login";
    renderMode();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    alertBox.innerHTML = "";
    submitBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.innerHTML = `<span class="spinner"></span>`;

    try {
      const payload =
        mode === "login"
          ? { email: emailInput.value.trim(), password: passwordInput.value }
          : { name: nameInput.value.trim(), email: emailInput.value.trim(), password: passwordInput.value };

      const data = await api(mode === "login" ? "/auth/login" : "/auth/register", {
        method: "POST",
        body: payload,
      });

      setSession(data.token, data.user);
      location.href = "dashboard.html";
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });

  renderMode();
})();
