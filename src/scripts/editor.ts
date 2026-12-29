const editor = document.querySelector<HTMLFormElement>("#editor")!;
const situacao = document.querySelector<HTMLElement>("#situacao")!;
const botao = editor.querySelector("button")!;

editor.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  botao.disabled = true;
  situacao.textContent = "Salvando…";
  const campos = Object.fromEntries(new FormData(editor));
  try {
    const r = await fetch("/admin/api/salvar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...campos, id: editor.dataset.id, versao: Number(editor.dataset.versao) }),
      redirect: "manual", // sessão vencida no Access leva à tela de login
    });
    if (r.ok) {
      editor.dataset.versao = String(((await r.json()) as { versao: number }).versao);
      situacao.textContent = "Salvo.";
    } else if (r.status === 409) {
      situacao.textContent = "Outra pessoa alterou este post. Seu texto continua aqui: copie-o antes de recarregar a página.";
    } else if (r.type === "opaqueredirect") {
      situacao.textContent = "Sua sessão terminou. Copie o texto, recarregue a página e entre de novo.";
    } else {
      situacao.textContent = `Não foi possível salvar (${r.status}). Seu texto continua aqui.`;
    }
  } catch {
    situacao.textContent = "Sem conexão. Seu texto continua aqui; tente de novo.";
  } finally {
    botao.disabled = false;
  }
});
