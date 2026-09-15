import axios from "axios"

export const request = axios.create({ timeout: 15_000 })

const useApi = () => ({ request })

export { useApi }
export default useApi
