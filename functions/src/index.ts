import { initializeApp } from "firebase-admin/app";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import OpenAI from "openai";

initializeApp();

const openAiApiKey = defineSecret("OPENAI_API_KEY");
const MAX_MESSAGE_LENGTH = 8_000;

export const atlasAssistant = onCall(
  {
    region: "southamerica-east1",
    secrets: [openAiApiKey],
    enforceAppCheck: false,
    timeoutSeconds: 60,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Faça login para usar o Atlas IA.");
    }

    const message = request.data?.message;
    if (typeof message !== "string" || !message.trim()) {
      throw new HttpsError("invalid-argument", "Envie uma mensagem válida.");
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      throw new HttpsError("invalid-argument", "A mensagem excede o limite de 8.000 caracteres.");
    }

    const openai = new OpenAI({ apiKey: openAiApiKey.value() });
    try {
      const response = await openai.responses.create({
        model: process.env.ATLAS_AI_MODEL || "gpt-6.2",
        instructions:
          "Você é o Atlas IA, assistente pessoal do aplicativo Atlas. " +
          "Converse em português brasileiro, de forma clara, cordial e objetiva. " +
          "Nesta fase inicial, você ainda não pode criar, editar ou excluir registros do usuário. " +
          "Não afirme que registrou compromissos, tarefas, anotações ou dados de saúde. " +
          "Se o usuário pedir uma ação no aplicativo, explique com transparência que a execução " +
          "será habilitada após a integração dos módulos e do banco de dados.",
        input: message.trim(),
        max_output_tokens: 700,
      });

      return { text: response.output_text, responseId: response.id };
    } catch (error) {
      console.error("Atlas AI request failed", error);
      throw new HttpsError("internal", "Não consegui responder agora. Tente novamente.");
    }
  },
);
