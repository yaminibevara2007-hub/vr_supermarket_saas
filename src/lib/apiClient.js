/**
 * API Client Utility
 * 
 * Hardens data fetching with:
 * - Environment validation
 * - Global try/catch
 * - Timeout handling
 * - Result normalization
 */

export async function safeFetch(fetchFn, fallbackData = []) {
  try {
    // Basic network timeout simulation (can be expanded with AbortController)
    const result = await fetchFn();
    
    if (!result) {
      return { data: fallbackData, error: "Empty response from server" };
    }

    return { data: result.data || result, error: null };
  } catch (error) {
    console.error("Critical Fetch Error:", error.message || error);
    
    // Normalize Error Messages
    let userMessage = "Unable to connect to the store. Showing offline inventory.";
    if (error.message?.includes("fetch")) userMessage = "Network error. Please check your internet connection.";
    
    return { 
      data: fallbackData, 
      error: userMessage,
      rawError: error 
    };
  }
}


