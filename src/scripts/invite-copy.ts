const FEEDBACK_MS = 1600;

const fallbackCopy = (value: string) => {
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  textarea.remove();
  return copied;
};

const copyText = async (value: string) => {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to the selection-based fallback for restricted contexts.
    }
  }
  return fallbackCopy(value);
};

const setupInviteCopy = () => {
  document.querySelectorAll<HTMLButtonElement>("[data-invite-copy]").forEach((button) => {
    if (button.dataset.inviteCopyReady === "true") return;
    button.dataset.inviteCopyReady = "true";

    const label = button.querySelector<HTMLElement>("[data-invite-copy-label]");
    const status = button
      .closest<HTMLElement>("[data-invite-rebate]")
      ?.querySelector<HTMLElement>("[data-invite-copy-status]");
    const originalLabel = label?.textContent ?? "";
    const copiedLabel = button.dataset.copiedLabel ?? originalLabel;
    const copiedStatus = button.dataset.copiedStatus ?? copiedLabel;
    const failedStatus = button.dataset.failedStatus ?? copiedLabel;
    let timer = 0;

    button.addEventListener("click", async () => {
      const copied = await copyText(button.dataset.inviteCopy ?? "");
      if (label) label.textContent = copied ? copiedLabel : failedStatus;
      button.classList.toggle("is-copied", copied);
      button.classList.toggle("is-failed", !copied);
      if (status) status.textContent = copied ? copiedStatus : failedStatus;

      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (label) label.textContent = originalLabel;
        button.classList.remove("is-copied", "is-failed");
        if (status) status.textContent = "";
      }, FEEDBACK_MS);
    });
  });
};

document.addEventListener("astro:page-load", setupInviteCopy);
setupInviteCopy();

export {};
