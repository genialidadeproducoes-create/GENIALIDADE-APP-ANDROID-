(() => {
  const API_URL = "https://genialidade-ia-preview.genialidadeproducoes.workers.dev/v1/chat";
  const form = document.getElementById("genialidadeIaForm");
  const input = document.getElementById("genialidadeIaInput");
  const list = document.getElementById("genialidadeIaMessages");
  const status = document.getElementById("genialidadeIaStatus");
  const send = document.getElementById("genialidadeIaSend");
  const clear = document.getElementById("genialidadeIaClear");
  if (!form || !input || !list || !status || !send || !clear) return;

  let history = [];
  let pending = false;
  let selectedContext = "";
  let conversationVersion = 0;
  let requestController = null;
  window.addEventListener("genialidade:context", (event) => {
    const context = event.detail?.context;
    const nextContext = typeof context === "string" ? context.slice(0, 6000) : "";
    if (!nextContext) return;
    // Uma ficha nova cancela qualquer envio anterior e isola a conversa seguinte.
    conversationVersion++;
    requestController?.abort();
    requestController = null;
    pending = false;
    send.disabled = false;
    input.disabled = false;
    send.textContent = "Enviar mensagem";
    history = [];
    selectedContext = nextContext;
    list.replaceChildren();
    status.textContent = "Nova ficha selecionada. A conversa anterior foi isolada.";
    addMessage("assistant", "Recebi o contexto da ficha " + (event.detail?.title || "selecionada") + (event.detail?.country ? " — " + event.detail.country : "") + ". Faça sua pergunta; somente os dados desta ficha serão enviados.");
  });

  function addMessage(role, content) {
    const article = document.createElement("article");
    article.className = "ia-message " + role;
    const label = document.createElement("b");
    label.textContent = role === "user" ? "Você" : "Genialidade IA";
    const paragraph = document.createElement("p");
    paragraph.textContent = content;
    article.append(label, paragraph);
    list.appendChild(article);
    list.scrollTop = list.scrollHeight;
  }

  function resetConversation() {
    conversationVersion++;
    requestController?.abort();
    requestController = null;
    pending = false;
    send.disabled = false;
    input.disabled = false;
    send.textContent = "Enviar mensagem";
    history = [];
    selectedContext = "";
    list.replaceChildren();
    addMessage("assistant", "Olá! Posso ajudar você a conhecer o aplicativo, encontrar ferramentas e organizar uma investigação. O que gostaria de fazer?");
    status.textContent = "Conversa limpa. Pronta para ajudar.";
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending) return;
    const content = input.value.trim();
    if (!content) {
      status.textContent = "Escreva uma mensagem antes de enviar.";
      input.focus();
      return;
    }
    if (content.length > 1200) {
      status.textContent = "Sua mensagem deve ter no máximo 1.200 caracteres.";
      return;
    }

    pending = true;
    const requestVersion = conversationVersion;
    requestController = new AbortController();
    send.disabled = true;
    send.textContent = "Enviando...";
    input.disabled = true;
    history.push({ role: "user", content });
    addMessage("user", content);
    input.value = "";
    status.textContent = "A Genialidade IA está preparando uma resposta...";

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-8), ...(selectedContext ? { context: selectedContext } : {}) }),
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        signal: requestController.signal
      });
      // AbortController é uma otimização; a versão também protege contra respostas tardias
      // caso a rede ou o mock de transporte conclua uma solicitação já cancelada.
      if (requestVersion !== conversationVersion) return;
      let data = {};
      try { data = await response.json(); } catch { /* resposta sem JSON */ }
      if (requestVersion !== conversationVersion) return;
      if (!response.ok) {
        const message = data.error || "Não foi possível obter uma resposta.";
        const error = new Error(message);
        error.status = response.status;
        throw error;
      }
      if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("A resposta recebida estava vazia.");
      history.push({ role: "assistant", content: data.reply });
      history = history.slice(-8);
      addMessage("assistant", data.reply);
      status.textContent = "Resposta recebida.";
    } catch (error) {
      if (requestVersion === conversationVersion) {
        history.pop();
        if (error?.name !== "AbortError") {
          if (error?.status === 503) {
            const notice = "A Genialidade IA está temporariamente desativada para proteger a cota gratuita. Nenhuma cobrança será feita. O restante do aplicativo continua disponível.";
            status.textContent = notice;
            addMessage("assistant", notice);
          } else if (error?.status === 429) {
            const notice = "O limite temporário de mensagens foi atingido. Aguarde um pouco antes de tentar novamente. Nenhuma nova tentativa será feita automaticamente.";
            status.textContent = notice;
            addMessage("assistant", notice);
          } else {
            status.textContent = error instanceof Error ? error.message : "Falha de conexão com a Genialidade IA.";
            addMessage("assistant", "Não consegui responder agora. Verifique sua conexão e tente novamente. Sua mensagem não foi salva pelo aplicativo.");
          }
        }
      }
    } finally {
      if (requestVersion === conversationVersion) {
        pending = false;
        requestController = null;
        send.disabled = false;
        send.textContent = "Enviar mensagem";
        input.disabled = false;
        input.focus();
      }
    }
  });

  clear.addEventListener("click", () => {
    if (pending) return;
    resetConversation();
    input.value = "";
  });

  document.querySelectorAll("[data-ia-prompt]").forEach((button) => {
    button.addEventListener("click", () => {
      if (pending) return;
      input.value = button.dataset.iaPrompt || "";
      input.focus();
    });
  });
})();
