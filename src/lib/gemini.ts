export async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_KEY is not defined");
  }

  // We will try these models in order. Prefer low-latency -lite models for speed,
  // and fall back to standard flash models if we encounter errors.
  const models = [
    "gemini-2.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-2.5-flash",
    "gemini-3.5-flash",
    "gemini-flash-latest"
  ];
  const maxRetries = 3;
  let lastError: Error | null = null;

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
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
            console.warn(`[Gemini API] Model ${model} received ${response.status}. Retrying in ${delay}ms... (Attempt ${attempt}/${maxRetries})`);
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
        
        if (err instanceof Error && err.name === 'AbortError') {
          lastError = new Error(`Gemini API timeout - No response from ${model} after 60 seconds.`);
        } else {
          lastError = err instanceof Error ? err : new Error(String(err));
        }

        // Retry on network/503/429 errors for the current model if under maxRetries
        if (attempt < maxRetries && !(err instanceof Error && err.name === 'AbortError')) {
          console.warn(`[Gemini API] Fetch error with ${model}: ${lastError.message}. Retrying in ${delay}ms... (Attempt ${attempt}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2;
          continue;
        }

        // If we exceeded maxRetries for this model, break the inner loop to try the next model
        console.warn(`[Gemini API] Model ${model} failed after ${maxRetries} attempts: ${lastError.message}. Trying next model...`);
        break;
      }
    }
  }
  
  throw lastError || new Error("Failed to call Gemini API after trying all candidate models.");
}

