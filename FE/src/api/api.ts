import axios from "axios";

export const api = axios.create({
  baseURL: "https://ev.sulisz.pl/api",
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const backendMessage =
      error.response?.data?.message || error.response?.data?.error;

    if (backendMessage) {
      error.message = backendMessage;
    } else if (error.response?.status === 401) {
      error.message = "Wystąpił błąd";
    }

    return Promise.reject(error);
  },
);
