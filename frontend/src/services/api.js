import { API_BASE_URL } from "../config/appConfig";
import { createApiClient } from "./apiClient";

export { ApiError } from "./apiClient";

const client = createApiClient({ baseUrl: API_BASE_URL });

export const apiRequest = client.apiRequest;
export const authRequest = client.authRequest;
export const fetchPrivateBlob = client.fetchPrivateBlob;
export const enablePrivateRequests = client.enable;
export const disablePrivateRequests = client.disable;
export const subscribeUnauthorized = client.onUnauthorized;
