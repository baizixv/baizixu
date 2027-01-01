type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
type InAppBrowser = "wechat" | "qq" | "other";

let themeObserver: MutationObserver | undefined;
let deferredPrompt: BeforeInstallPromptEvent | undefined;
let cleanupInstall: (() => void) | undefined;
let toastTimer: number | undefined;
let lastToastAt = 0;

const fallbackInstallMessage = "安装成功，已添加到主屏幕";
const fallbackCopiedMessage = "链接已复制，请粘贴到默认浏览器中打开";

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

const isAndroid = () => /Android/i.test(navigator.userAgent);

const detectPlatform = (): "ios" | "android" | "desktop" => {
  const ua = navigator.userAgent;
  const isIpad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPad|iPhone|iPod/.test(ua) || isIpad) return "ios";
  if (isAndroid()) return "android";
  return "desktop";
};

/** 识别微信、QQ、微博等应用内浏览器；这些环境通常禁止安装 PWA，也无法由网页拉起系统浏览器。 */
const detectInAppBrowser = (): InAppBrowser | null => {
  const ua = navigator.userAgent;
  if (!/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return null;
  if (/MicroMessenger|wxwork/i.test(ua)) return "wechat";
  if (/\bQQ\//.test(ua)) return "qq";
  if (/Weibo|DingTalk|AlipayClient|Feishu|Lark|aweme|BytedanceWebview|XiaoHongShu|discover\/|baiduboxapp|FBAN|FBAV|Instagram/i.test(ua)) return "other";
  return null;
};

const closeOverlay = (selector: string) => {
  document.querySelector<HTMLElement>(selector)?.setAttribute("hidden", "");
  if (!document.querySelector(".contact-modal:not([hidden])")) document.body.classList.remove("modal-open");
};

const showOverlay = (modal: HTMLElement) => {
  modal.removeAttribute("hidden");
  document.body.classList.add("modal-open");
};

const updateInstallButton = () => {
  const button = document.querySelector<HTMLButtonElement>("#install-button");
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  // 支持 beforeinstallprompt 的浏览器直接调起安装；其余浏览器显示对应平台的安装说明。
  if (button) button.hidden = standalone;
};

const openInstallHelp = () => {
  const help = document.querySelector<HTMLDivElement>("#install-help");
  if (!help) return;
  const platform = detectPlatform();
  help.querySelectorAll<HTMLElement>("[data-install-help]").forEach((step) => {
    step.hidden = step.dataset.installHelp !== platform;
  });
  showOverlay(help);
  help.querySelector<HTMLButtonElement>("#install-help-confirm")?.focus();
};

/** Android 上尝试通过 intent:// 唤起系统默认浏览器；微信等应用可能拦截，弹层引导会继续保留。 */
const tryOpenDefaultBrowser = () => {
  const { protocol, host, pathname, search, hash, href } = location;
  const scheme = protocol.replace(":", "");
  const fallback = encodeURIComponent(href);
  location.href = `intent://${host}${pathname}${search}${hash}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallback};end`;
};

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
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
  const installHelpConfirm = document.querySelector<HTMLButtonElement>("#install-help-confirm");
  const openBrowser = document.querySelector<HTMLDivElement>("#open-browser");
  const openBrowserClose = document.querySelector<HTMLButtonElement>("#open-browser-close");
  const openBrowserJump = document.querySelector<HTMLButtonElement>("#open-browser-jump");
  const openBrowserCopy = document.querySelector<HTMLButtonElement>("#open-browser-copy");

  const openInAppHelp = (inApp: InAppBrowser) => {
    if (!openBrowser) return;
    openBrowser.querySelectorAll<HTMLElement>("[data-open-browser]").forEach((step) => {
      step.hidden = step.dataset.openBrowser !== inApp;
    });
    if (openBrowserJump) openBrowserJump.hidden = !isAndroid();
    showOverlay(openBrowser);
    openBrowserClose?.focus();
  };

  const onInstallClick = async () => {
    const inApp = detectInAppBrowser();
    if (inApp) {
      openInAppHelp(inApp);
      return;
    }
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
  const onInstallHelpClose = () => closeOverlay("#install-help");
  const onInstallHelpConfirm = () => closeOverlay("#install-help");
  const onOpenBrowserClose = () => closeOverlay("#open-browser");
  const onOpenBrowserJump = () => tryOpenDefaultBrowser();
  const onOpenBrowserCopy = async () => {
    await copyText(location.href);
    showToast(openBrowserCopy?.dataset.copyMessage || fallbackCopiedMessage);
  };
  const onInstallHelpClick = (event: MouseEvent) => {
    if (event.target === installHelp) closeOverlay("#install-help");
  };
  const onOpenBrowserClick = (event: MouseEvent) => {
    if (event.target === openBrowser) closeOverlay("#open-browser");
  };
  const onOverlayKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    closeOverlay("#install-help");
    closeOverlay("#open-browser");
  };

  installButton?.addEventListener("click", onInstallClick);
  installHelp?.addEventListener("click", onInstallHelpClick);
  installHelpClose?.addEventListener("click", onInstallHelpClose);
  installHelpConfirm?.addEventListener("click", onInstallHelpConfirm);
  openBrowser?.addEventListener("click", onOpenBrowserClick);
  openBrowserClose?.addEventListener("click", onOpenBrowserClose);
  openBrowserJump?.addEventListener("click", onOpenBrowserJump);
  openBrowserCopy?.addEventListener("click", onOpenBrowserCopy);
  document.addEventListener("keydown", onOverlayKeyDown);
  cleanupInstall = () => {
    installButton?.removeEventListener("click", onInstallClick);
    installHelp?.removeEventListener("click", onInstallHelpClick);
    installHelpClose?.removeEventListener("click", onInstallHelpClose);
    installHelpConfirm?.removeEventListener("click", onInstallHelpConfirm);
    openBrowser?.removeEventListener("click", onOpenBrowserClick);
    openBrowserClose?.removeEventListener("click", onOpenBrowserClose);
    openBrowserJump?.removeEventListener("click", onOpenBrowserJump);
    openBrowserCopy?.removeEventListener("click", onOpenBrowserCopy);
    document.removeEventListener("keydown", onOverlayKeyDown);
    closeOverlay("#install-help");
    closeOverlay("#open-browser");
  };
  updateInstallButton();
};

document.addEventListener("astro:page-load", setupPwa);
setupPwa();

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredPrompt = event as BeforeInstallPromptEvent;
  closeOverlay("#install-help");
  updateInstallButton();
});

window.addEventListener("appinstalled", () => {
  deferredPrompt = undefined;
  closeOverlay("#install-help");
  closeOverlay("#open-browser");
  updateInstallButton();
  showToast(getInstallMessage());
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
    // PWA installation is progressive enhancement; the site remains usable without it.
  });
}

export {};
