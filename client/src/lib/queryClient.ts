import { QueryClient } from "@tanstack/react-query";

export const apiRequest = async (method: string, endpoint: string, body?: any) => {
  const options: RequestInit = {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(endpoint, options);
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Request failed');
  }
  
  return response.json();
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
      queryFn: async ({ queryKey }) => {
        const [endpoint, params] = queryKey;
        const queryParams = params ? `?${new URLSearchParams(params as Record<string, string>)}` : '';
        return apiRequest('GET', `${endpoint}${queryParams}`);
      }
    }
  }
});
