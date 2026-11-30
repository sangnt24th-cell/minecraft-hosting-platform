import axios from 'axios';

// Đổi URL này nếu backend chạy ở địa chỉ khác
// Dev: mặc định gọi backend ở localhost:3000.
// Production: file .env.production đặt VITE_API_URL rỗng -> gọi cùng địa chỉ với trang web (nginx chuyển tiếp về backend).
export const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Nếu token hết hạn/không hợp lệ, tự động đăng xuất về trang login
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);
