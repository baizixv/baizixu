type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let themeObserver: MutationObserver | undefined;
let deferredPrompt: BeforeInstallPromptEvent | undefined;
let cleanupInstall: (() => void) | undefined;
let toastTimer: number | undefined;
let lastToastAt = 0;

const fallbackInstallMessage = "安装成功，已添加到主屏幕";

const getInstallMessage = () =>
  document.querySelector<HTMLButtonElement>("#install-button")?.dataset.installSuccess || fallbackInstallMessage;

const showToast = (message: string) => {
  // userChoice(accepted) 和 appinstalled 可能先后触发，去重避免重复提示。
  const now = Date.now();
  if (now - lastToastAt < 1500) return;
  lastToastAt = now;

  let toast = document.querySelector<HTMLDivElement>("#pwa-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "pwa-toast";
    toast.className = "pwa-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    document.querySelector("#pwa-toast")?.classList.remove("show");
  }, 3200);
};

const updateInstallButton = () => {
  const button = document.querySelector<HTMLButtonElement>("#install-button");
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  // 支持 beforeinstallprompt 的浏览器直接调起安装；其余浏览器（如 iOS Safari）点击后显示安装说明。
  if (button) button.hidden = standalone;
};

const closeInstallHelp = () => {
  document.querySelector<HTMLDivElement>("#install-help")?.setAttribute("hidden", "");
  document.body.classList.remove("modal-open");
};

const detectPlatform = (): "ios" | "android" | "desktop" => {
  const ua = navigator.userAgent;
  const isIpad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPad|iPhone|iPod/.test(ua) || isIpad) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
};

const openInstallHelp = () => {
  const help = document.querySelector<HTMLDivElement>("#install-help");
  if (!help) return;
  const platform = detectPlatform();
  help.querySelectorAll<HTMLElement>("[data-install-help]").forEach((step) => {
    step.hidden = step.dataset.installHelp !== platform;
  });
  help.removeAttribute("hidden");
  document.body.classList.add("modal-open");
  help.querySelector<HTMLButtonElement>("#install-help-close")?.focus();
};

const setupPwa = () => {
  themeObserver?.disconnect();
  cleanupInstall?.();

  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const themeColors: Record<string, string> = {
    nightfall: "#050b0c",
    moss: "#04100d",
    tide: "#040b12",
    ember: "#0a0606",
  };
  const updateThemeColor = () => {
    if (!themeColor) return;
    const skin = document.documentElement.dataset.skin;
    themeColor.content = themeColors[skin ?? ""] ?? themeColors.nightfall;
  };
  updateThemeColor();
  themeObserver = new MutationObserver(updateThemeColor);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-skin"],
  });

  const installButton = document.querySelector<HTMLButtonElement>("#install-button");
  const installHelp = document.querySelector<HTMLDivElement>("#install-help");
  const installHelpClose = document.querySelector<HTMLButtonElement>("#install-help-close");

  const onInstallClick = async () => {
    if (!deferredPrompt) {
      openInstallHelp();
      return;
    }
    deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    deferredPrompt = undefined;
    updateInstallButton();
    if (choice.outcome === "accepted") showToast(getInstallMessage());
  };
  const onInstallHelpClick = (event: MouseEvent) => {
    if (event.target === installHelp) closeInstallHelp();
  };
  const onInstallHelpKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") closeInstallHelp();
  };

  installButton?.addEventListener("click", onInstallClick);
  installHelp?.addEventListener("click", onInstallHelpClick);
  installHelpClose?.addEventListener("click", closeInstallHelp);
  document.addEventListener("keydown", onInstallHelpKeyDown);
  cleanupInstall = () => {
    installButton?.removeEventListener("click", onInstallClick);
    installHelp?.removeEventListener("click", onInstallHelpClick);
    installHelpClose?.removeEventListener("click", closeInstallHelp);
    document.removeEventListener("keydown", onInstallHelpKeyDown);
    closeInstallHelp();
  };
  updateInstallButton();
};

document.addEventListener("astro:page-load", setupPwa);
setupPwa();

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredPrompt = event as BeforeInstallPromptEvent;
  closeInstallHelp();
  updateInstallButton();
});

window.addEventListener("appinstalled", () => {
  deferredPrompt = undefined;
  closeInstallHelp();
  updateInstallButton();
  showToast(getInstallMessage());
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
    // PWA installation is progressive enhancement; the site remains usable without it.
  });
}

export {};
