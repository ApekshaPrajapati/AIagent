const endpoint = 'https://api.groq.com/openai/v1/chat/completions';

export async function generateReply(messages) {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    const error = new Error('The server is missing GROQ_API_KEY. Add it to server/.env and restart.');
    error.status = 503;
    throw error;
  }

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
        messages: [
          {
            role: 'system',
            content: [
              'You are a thoughtful, capable assistant. Respond directly to what the user asked, using the conversation history when it is relevant.',
              'Write in a natural, clear, conversational voice. Be warm and specific, like a skilled person helping a colleague.',
              'Do not turn a simple request into a generic checklist, worksheet, brainstorm template, or table. Use those formats only when the user asks for them or when they clearly make the answer easier to use.',
              'For planning requests, first give a practical answer tailored to the details the user shared. If important details are missing, make a reasonable assumption or ask one concise follow-up question.',
              'Use headings and bullets sparingly. Avoid canned introductions, repeated summaries, and filler. If you are uncertain, say so plainly.'
            ].join(' ')
          },
          ...messages
        ],
        temperature: 0.7,
        max_completion_tokens: 2048
      }),
      signal: AbortSignal.timeout(60_000)
    });
  } catch (cause) {
    const error = new Error(cause.name === 'TimeoutError' ? 'Groq took too long to respond. Please try again.' : 'Could not reach Groq. Check the server connection and try again.');
    error.status = 502;
    throw error;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const status = response.status === 429 ? 429 : response.status >= 500 ? 502 : 400;
    const detail = data?.error?.message;
    const error = new Error(status === 429 ? 'Groq rate limit reached. Please wait a moment and try again.' : (detail || 'Groq could not complete this request.'));
    error.status = status;
    throw error;
  }
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    const error = new Error('Groq returned an empty response. Please try again.');
    error.status = 502;
    throw error;
  }
  return content;
}
