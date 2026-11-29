import axios from "axios";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 20000,
});

// Tự động thêm JWT vào request.
axiosClient.interceptors.request.use(
  function (config) {
    const accessToken = localStorage.getItem("accessToken");

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  },

  function (error) {
    return Promise.reject(error);
  },
);

// Xử lý token không hợp lệ.
axiosClient.interceptors.response.use(
  function (response) {
    return response;
  },

  function (error) {
    const accessToken = localStorage.getItem("accessToken");
    const url = error.config?.url || "";

    const laYeuCauXacThuc =
      url.includes("/xac-thuc/dang-nhap") || url.includes("/xac-thuc/dang-ky/");

    if (error.response?.status === 401 && accessToken && !laYeuCauXacThuc) {
      localStorage.removeItem("accessToken");

      window.dispatchEvent(new Event("murmur:unauthorized"));
    }

    return Promise.reject(error);
  },
);

export default axiosClient;
