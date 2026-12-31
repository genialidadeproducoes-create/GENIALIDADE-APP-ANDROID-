"use strict";

(() => {
  const button = document.querySelector("#pwaInstallBtn");
  const status = document.querySelector("#pwaInstallStatus");
  if (!button || !status) return;

  let deferredPrompt = null;
  const isStandalone = () =>
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    navigator.standalone === true;

  const announce = message => {
    status.textContent = message;
    status.hidden = false;
  };

  if (isStandalone()) {
    button.hidden = true;
    announce("GENIALIDADE ICEH está aberto no modo instalado.");
    return;
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    button.disabled = false;
    button.textContent = "Instalar GENIALIDADE ICEH";
    announce("Instalação disponível neste navegador. Toque no botão para continuar.");
  });

  button.addEventListener("click", async () => {
    if (!deferredPrompt) {
      announce(
        "Se estiver no Android com Chrome: abra o menu ⋮ e escolha “Instalar app” ou “Adicionar à tela inicial”. " +
        "No iPhone/iPad com Safari: toque em Compartilhar e depois “Adicionar à Tela de Início”. " +
        "Se a opção não aparecer, confirme que o site está em HTTPS e tente novamente após carregar a página."
      );
      return;
    }

    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    button.disabled = true;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === "accepted") {
        announce("Pedido de instalação aceito. Conclua a confirmação apresentada pelo navegador.");
      } else {
        announce("Instalação não concluída. Você pode tentar novamente pelo botão ou pelo menu do navegador.");
      }
    } catch {
      announce("O navegador não concluiu o pedido. Use o menu do navegador para instalar ou adicionar à tela inicial.");
    } finally {
      button.disabled = false;
    }
  });

  window.addEventListener("appinstalled", () => {
    button.hidden = true;
    announce("GENIALIDADE ICEH foi instalado neste dispositivo.");
  });
})();
