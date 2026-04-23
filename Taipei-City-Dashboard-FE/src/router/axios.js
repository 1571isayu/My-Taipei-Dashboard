/* eslint-disable indent */
// Developed by Taipei Urban Intelligence Center 2023-2024

// This file centrally handles all axios requests made in the application.

import axios from "axios";
import { useAuthStore } from "../store/authStore";
import { useDialogStore } from "../store/dialogStore";
import { useContentStore } from "../store/contentStore";

const http = axios.create({
	baseURL: import.meta.env.VITE_API_URL,
	headers: {
		"Content-Type": "application/json",
	},
});
// --- Response Handler 修正版 ---
http.interceptors.response.use(
	(response) => {
		const authStore = useAuthStore();
		const contentStore = useContentStore();

		// ✅ 修正：成功拿回資料後，要把 Loading 關掉！
		contentStore.loading = false;

		if (response.data.token) {
			authStore.token = response.data.token;
			localStorage.setItem("token", response.data.token);
		}
		return response;
	},
	(error) => {
		const dialogStore = useDialogStore();
		const contentStore = useContentStore();
		const authStore = useAuthStore();

		contentStore.error = true;
		contentStore.loading = false; // 失敗時有關掉，這點原本是對的

		// 🛡️ 安全檢查：防止 error.response 是 undefined (例如網路斷線)
		if (!error.response) {
			dialogStore.showNotification(
				"fail",
				"網路連線異常，請檢查網路狀態",
			);
			return Promise.reject(error);
		}

		switch (error.response.status) {
			case 401:
				// ... 原本的 401 邏輯
				break;
			case 500:
				// 這裡會跳出通知，但畫面會卡在 v-else，因為 data 沒進去
				dialogStore.showNotification(
					"fail",
					"500，伺服器崩潰了，請聯絡管理員",
				);
				break;
			// ... 其他 case
		}
		return Promise.reject(error);
	},
);
// Response Handler
http.interceptors.response.use(
	(response) => {
		// handle loading directly in request since sometimes requests are stringed together
		const authStore = useAuthStore();
		if (response.data.token) {
			authStore.token = response.data.token;
			localStorage.setItem("token", response.data.token);
		}
		return response;
	},
	(error) => {
		const dialogStore = useDialogStore();
		const authStore = useAuthStore();
		const contentStore = useContentStore();

		contentStore.error = true;
		contentStore.loading = false;

		switch (error.response.status) {
			case 401:
				if (authStore.token) {
					dialogStore.showNotification(
						"fail",
						"401，登入逾時，請重新登入",
					);
					authStore.handleLogout();
				} else {
					dialogStore.showNotification(
						"fail",
						"登入錯誤，請確認帳號密碼是否正確",
					);
				}
				break;
			case 403:
				if (authStore.token) {
					dialogStore.showNotification(
						"fail",
						"403，沒有權限執行此動作",
					);
				}
				break;
			case 429:
				dialogStore.showNotification(
					"fail",
					"429，請求過於頻繁，請稍後再試",
				);
				break;
			case 500:
				dialogStore.showNotification(
					"fail",
					"500，伺服器錯誤，動作無法完成",
				);
				break;
			default:
				dialogStore.showNotification(
					"fail",
					`${error.response.status}，${error.response.data.message}`,
				);
				break;
		}
		return Promise.reject(error);
	},
);

export default http;
