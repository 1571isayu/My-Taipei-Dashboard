/* Developed by Taipei Urban Intelligence Center 2023-2024*/

// Lead Developer:  Igor Ho (Full Stack Engineer)
// Data Pipelines:  Iima Yu (Data Scientist)
// Design and UX: Roy Lin (Prev. Consultant), Chu Chen (Researcher)
// Systems: Ann Shih (Systems Engineer)
// Testing: Jack Huang (Data Scientist), Ian Huang (Data Analysis Intern)

/* Department of Information Technology, Taipei City Government */

import { createRouter, createWebHistory } from "vue-router";
import { useContentStore } from "../store/contentStore";
import { useMapStore } from "../store/mapStore";
import { useAuthStore } from "../store/authStore";
import { useAdminStore } from "../store/adminStore";
import DashboardView from "../views/DashboardView.vue";
import MapView from "../views/MapView.vue";
import ComponentView from "../views/ComponentView.vue";
import ComponentInfoView from "../views/ComponentInfoView.vue";
import EmbedView from "../views/EmbedView.vue";

const routes = [
	{
		path: '/tracking',
		name: 'tracking',
		component: MapView, // 直接使用匯入的 MapView
		meta: {
			title: '清運服務追蹤'
		}
	},
	{
		path: "/",
		redirect: "/dashboard",
	},
	{
		path: "/callback",
		name: "callback",
		component: () => import("../views/CallBack.vue"),
	},
	{
		path: "/dashboard",
		name: "dashboard",
		component: DashboardView,
	},
	{
		path: "/mapview",
		name: "mapview",
		component: MapView,
	},
	{
		path: "/component",
		name: "component",
		component: ComponentView,
	},
	{
		path: "/component/:index",
		name: "component-info",
		component: ComponentInfoView,
	},
	{
		path: "/embed/:id/:city",
		name: "embed",
		component: EmbedView,
	},
	{
		path: "/embed",
		redirect: "/embed/0",
	},
	{
		path: "/admin",
		redirect: "/admin/dashboard?city=taipei",
	},
	{
		path: "/admin/user",
		name: "admin-user",
		component: () => import("../views/admin/AdminUser.vue"),
	},
	{
		path: "/admin/contributor",
		name: "admin-contributor",
		component: () => import("../views/admin/AdminContributor.vue"),
	},
	{
		path: "/admin/dashboard",
		name: "admin-dashboard",
		component: () => import("../views/admin/AdminDashboard.vue"),
	},
	{
		path: "/admin/edit-component",
		name: "admin-edit-component",
		component: () => import("../views/admin/AdminEditComponent.vue"),
	},
	{
		path: "/admin/issue",
		name: "admin-issue",
		component: () => import("../views/admin/AdminIssue.vue"),
	},
	{
		path: "/admin/disaster",
		name: "admin-disaster",
		component: () => import("../views/admin/AdminDisaster.vue"),
	},
	{
		path: "/:pathMatch(.*)*",
		name: "notFoundRedirect",
		redirect: "/dashboard",
	},
];

const router = createRouter({
	history: createWebHistory(import.meta.env.BASE_URL),
	base: import.meta.env.BASE_URL,
	routes,
});

// Sets route name to currentPath in authStore
router.beforeEach((to) => {
	const authStore = useAuthStore();

	if (to.name && to.name.includes("admin")) {
		authStore.setCurrentPath("admin");
		return;
	}
	authStore.setCurrentPath(to.name);
});

// Redirects blocked routes in mobile mode
router.beforeEach((to) => {
	const authStore = useAuthStore();
	if (authStore.isMobileDevice && authStore.isNarrowDevice) {
		if (
			!["dashboard", "component-info", "callback", "embed", "mapview", "tracking"].includes(
				to.name
			)
		) {
			router.push("/dashboard");
		}
	} else if (authStore.token) {
		if (to.name === "callback") {
			router.push("/dashboard");
		}
	}
});

// Redirects unauthenticated routes
router.beforeEach((to) => {
	const authStore = useAuthStore();
	if (to.name && to.name.includes("admin")) {
		if (!authStore.user.is_admin || !authStore.token) {
			if (authStore.user.is_admin === false) {
				router.push("/dashboard");
			} else {
				setTimeout(() => {
					if (!authStore.user.is_admin) {
						router.push("/dashboard");
					}
				}, 200);
			}
		}
	} else if (to.name === "component") {
		if (!authStore.token) {
			router.push("/dashboard");
		}
	} else if (to.name === "component-info") {
		if (!authStore.token && !authStore.isNarrowDevice) {
			router.push("/dashboard");
		}
	}
});

// Handles content related tasks (gets content for each route)
router.beforeEach((to) => {
	const contentStore = useContentStore();
	const mapStore = useMapStore();

	// 1. 判斷是否為地圖類頁面 (包含新加入的 tracking)
	if (
		to.path.toLowerCase() === "/dashboard" ||
		to.path.toLowerCase() === "/mapview" ||
		to.path.toLowerCase() === "/tracking"
	) {
		contentStore.clearEditDashboard();
		contentStore.setRouteParams(to.path, to.query.index, to.query.city);

		// 【關鍵！】如果是 tracking，手動給它一個標題和圖示
		if (to.path.toLowerCase() === "/tracking") {
			contentStore.currentDashboard = {
				name: "清運服務即時追蹤",
				icon: "local_shipping", // Material Icon 的垃圾車圖示
				components: []
			};
		}
	} else if (
		to.path.toLowerCase() === "/component" ||
		to.name === "component-info"
	) {
		contentStore.setDashboards(true);
	} else {
		contentStore.clearCurrentDashboard();
	}

	// 2. 地圖清除邏輯：不要在 tracking 頁面清空地圖
	if (to.path.toLowerCase() !== "/mapview" && to.path.toLowerCase() !== "/tracking") {
		mapStore.clearEntireMap();
	}
	else if (to.path.toLowerCase() === "/mapview" || to.path.toLowerCase() === "/tracking") {
		mapStore.clearOnlyLayers();
	}
});

// Handles admin related tasks (gets content for each route)
router.beforeEach((to) => {
	const adminStore = useAdminStore();
	if (
		to.path.toLowerCase() === "/admin/dashboard"
	) {
		adminStore.setRouteParams(to.query.city);
	}
});

export default router;