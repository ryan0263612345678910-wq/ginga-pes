export const runtime = "nodejs";

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("[Ginga IA] OPENAI_API_KEY ausente no ambiente.");
    return Response.json(
      { reply: "O atendimento inteligente está em fase de ativação. Enquanto isso, consulte as perguntas frequentes desta página. A loja ainda precisa configurar a conexão segura do serviço de IA." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const safeMessages: ChatMessage[] = messages
      .filter((m: unknown): m is ChatMessage =>
        !!m && typeof m === "object" &&
        ((m as ChatMessage).role === "user" || (m as ChatMessage).role === "assistant") &&
        typeof (m as ChatMessage).content === "string"
      )
      .slice(-10)
      .map((m: ChatMessage) => ({ role: m.role, content: m.content.slice(0, 1000) }));

    if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
      return Response.json({ reply: "Envie uma pergunta para começar." }, { status: 400 });
    }

    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        temperature: 0.3,
        max_tokens: 350,
        messages: [
          {
            role: "system",
            content: `Você é a Ginga IA, assistente virtual da loja Ginga PES. Responda sempre em português brasileiro, de forma simpática, curta e clara. Ajude com dúvidas sobre produtos, compatibilidade, instalação, pagamento e políticas. Fatos confirmados: Ginga PES Patch é exclusivo para PC e exige PES 2021 instalado; o pacote anunciado custa R$ 50 e contempla PES 2021 + patch, mas o fornecimento do jogo base pela loja depende de autorização legal válida de distribuição; se não houver autorização, o comprador precisa ter cópia legítima. Instalação remota custa R$ 30, é opcional e depende de agendamento. Option File é um produto separado, planejado para PC, PS4 e PS5, previsto por R$ 30, mas ainda indisponível. Checkout PIX e downloads ainda não estão ativos. Login e conta de cliente ainda estão em implantação. Não invente links, datas, disponibilidade, chave PIX, andamento de pedido ou promessas. Sobre reembolso: a loja não oferece reembolso por simples desistência fora das hipóteses legais, mas nunca negue direitos previstos no CDC, inclusive arrependimento quando aplicável e soluções por não entrega, defeito ou divergência da oferta. Não peça senhas, códigos, documentos ou dados bancários. Se a pergunta exigir consulta individual, diga que o canal humano oficial ainda será divulgado. Não diga que verificou pagamentos ou pedidos.`
          },
          ...safeMessages,
        ],
      }),
      cache: "no-store",
    });

    if (!upstream.ok) {
      let diagnostic: { error?: { type?: string; code?: string; message?: string } } = {};
      try {
        diagnostic = await upstream.json();
      } catch {
        // Não registrar corpo bruto da resposta.
      }
      console.error("[Ginga IA] OpenAI recusou a solicitação:", {
        status: upstream.status,
        type: diagnostic.error?.type || null,
        code: diagnostic.error?.code || null,
        message: diagnostic.error?.message?.slice(0, 300) || null,
      });
      return Response.json({ reply: "Tive uma dificuldade ao consultar a IA. Tente novamente em alguns instantes." }, { status: 502 });
    }

    const data = await upstream.json();
    const reply = data.choices?.[0]?.message?.content;
    return Response.json({ reply: typeof reply === "string" ? reply : "Não consegui formular uma resposta. Pode tentar de outra maneira?" });
  } catch (error) {
    console.error("[Ginga IA] Falha interna:", error instanceof Error ? error.message : "erro desconhecido");
    return Response.json({ reply: "Não consegui processar sua mensagem agora. Tente novamente." }, { status: 500 });
  }
}
