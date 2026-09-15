import { createAuthTransport } from "@/lib/auth/transport"

const apiBaseURL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3002/api"

export const authTransport = createAuthTransport({ baseURL: apiBaseURL })
export const request = authTransport.request

const useApi = () => ({ request })

export { useApi }
export default useApi
