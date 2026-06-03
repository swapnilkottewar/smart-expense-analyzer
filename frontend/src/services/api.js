import axios from "axios";

const API = axios.create({
  baseURL: `${process.env.REACT_APP_API_URL || "http://127.0.0.1:5000"}/api`,
});

export function getStoredUserId() {
  const storedUserId = localStorage.getItem("user_id");

  if (storedUserId) {
    return storedUserId;
  }

  const storedUser = localStorage.getItem("user");

  if (!storedUser) {
    return null;
  }

  try {
    const user = JSON.parse(storedUser);
    return user.user_id || user.id || null;
  } catch {
    return null;
  }
}

API.interceptors.request.use((config) => {
  const userId = getStoredUserId();
  const authPaths = ["/login", "/register"];

  if (!userId || authPaths.includes(config.url)) {
    return config;
  }

  config.headers = {
    ...(config.headers || {}),
    "X-User-Id": userId,
  };

  if (["get", "delete"].includes(config.method)) {
    config.params = {
      ...(config.params || {}),
      user_id: userId,
    };
    return config;
  }

  if (config.data instanceof FormData) {
    if (!config.data.has("user_id")) {
      config.data.append("user_id", userId);
    }
    return config;
  }

  config.data = {
    ...(config.data || {}),
    user_id: userId,
  };

  return config;
});

export default API;
