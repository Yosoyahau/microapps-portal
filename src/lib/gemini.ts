export async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_KEY is not defined");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${apiKey}`;

  const maxRetries = 3;
  let delay = 1000; // start with 1 second delay

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text();
        
        // If it's a 503 (service unavailable) or 429 (rate limit), retry with backoff
        if ((response.status === 503 || response.status === 429) && attempt < maxRetries) {
          console.warn(`[Gemini API] Received ${response.status}. Retrying in ${delay}ms... (Attempt ${attempt}/${maxRetries})`);
          clearTimeout(timeoutId);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2; // exponential backoff
          continue;
        }
        
        throw new Error(`Gemini API error: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      const resultText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!resultText) {
        throw new Error("Invalid response from Gemini API");
      }

      clearTimeout(timeoutId);

      // Clean up markdown block wrapping if present
      const cleanText = resultText
        .replace(/^```markdown\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      return cleanText;

    } catch (err: unknown) {
      clearTimeout(timeoutId);
      
      // Retry on network errors
      if (attempt < maxRetries && !(err instanceof Error && err.name === 'AbortError')) {
        console.warn(`[Gemini API] Fetch error: ${err instanceof Error ? err.message : err}. Retrying in ${delay}ms... (Attempt ${attempt}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
        continue;
      }
      
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Gemini API timeout - No response after 60 seconds.');
      }
      throw err;
    }
  }
  
  throw new Error("Failed to call Gemini API after maximum retries.");
}
