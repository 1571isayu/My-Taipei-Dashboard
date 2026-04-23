<script setup>

import {
	onBeforeMount,
	onMounted,
	onBeforeUnmount,
	ref,
	computed,
	watch,
} from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "./store/authStore";
import { useDialogStore } from "./store/dialogStore";
import { useContentStore } from "./store/contentStore";
import { useMapStore } from "./store/mapStore";

import NavBar from "./components/utilities/bars/NavBar.vue";
import SideBar from "./components/utilities/bars/SideBar.vue";
import AdminSideBar from "./components/utilities/bars/AdminSideBar.vue";
import SettingsBar from "./components/utilities/bars/SettingsBar.vue";
import NotificationBar from "./components/dialogs/NotificationBar.vue";
import InitialWarning from "./components/dialogs/InitialWarning.vue";
import ComponentSideBar from "./components/utilities/bars/ComponentSideBar.vue";
import LogIn from "./components/dialogs/LogIn.vue";
import ChatBox from "./components/dialogs/ChatBox.vue";
import ChatBotIcon from "./components/icons/ChatBotIcon.vue";
import TrackingSideBar from "./components/utilities/bars/TrackingSideBar.vue";

const authStore = useAuthStore();
const dialogStore = useDialogStore();
const contentStore = useContentStore();
const timeToUpdate = ref(600);

const mapStore = useMapStore();
const route = useRoute();
const updateBoards = import.meta.env.VITE_PERSONAL_BOARD_UPDATE?.split(",") || [];
const frequency = ref(600);
const isMappedToUpdateBoards = ref(false);
// Chatroom
const isChatBtnShow = ref(true);
const isChatBoxShow = ref(false);
// Timers
let chartTimer = null;
let crowdingTimer = null;
let timeTimer = null;
let mrtTimer = null;
// Update 狀態
let isCrowdingUpdating = false;

// eslint-disable-next-line no-unused-vars
const boardIndex = ref(null);
// eslint-disable-next-line no-unused-vars
const board = ref(null);
// eslint-disable-next-line no-unused-vars
const updateBoardsMap = computed(() => {
	let needUpdateBoards = [];
	updateBoards.map((board) => {
		const id = board.split(":")[0];
		const updateSeconds = board.split(":")[1];
		needUpdateBoards.push({ id, frequency: updateSeconds });
	});
	return needUpdateBoards;
});

const formattedTimeToUpdate = computed(() => {
	const minutes = Math.floor(timeToUpdate.value / 60);
	const seconds = timeToUpdate.value % 60;
	return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
});

function reloadChartData() {
	if (!["dashboard", "mapview", "tracking"].includes(authStore.currentPath)) return;
	contentStore.updateCurrentDashboardAllChartData();
	timeToUpdate.value = frequency.value;

	if (isMappedToUpdateBoards.value) {
		reloadMapData();
	}
}

async function reloadCrowdingChartData() {
	if (!["dashboard", "mapview", "tracking"].includes(authStore.currentPath)) return;
	if (isCrowdingUpdating) return;
	isCrowdingUpdating = true;
	try {
		await contentStore.updateCurrentDashboardCertainChartData();
	} finally {
		isCrowdingUpdating = false;
	}
}

function updateTimeToUpdate() {
	if (!["dashboard", "mapview", "tracking"].includes(authStore.currentPath)) return;
	if (timeToUpdate.value <= 0) {
		timeToUpdate.value = 0;
		reloadChartData();
		return;
	}
	timeToUpdate.value -= 5;
}

function reloadMapData() {
	if (!["mapview", "tracking"].includes(authStore.currentPath)) return;
	if (!mapStore.map) return;

	mapStore.currentVisibleLayers.forEach((layerName) => {
		if (mapStore.map.getLayer(layerName)) {
			mapStore.map.removeLayer(layerName);
		}
		if (mapStore.map.getSource(`${layerName}-source`)) {
			mapStore.map.removeSource(`${layerName}-source`);
		}
		const layerConfig = mapStore.mapConfigs[layerName];
		if (!layerConfig) return;

		if (layerConfig.source === "geojson") {
			mapStore.fetchLocalGeoJson(layerConfig);
		} else if (layerConfig.source === "raster") {
			mapStore.addRasterSource(layerConfig);
		}
	});
}

function reload3DMRTMapData() {
	if (!["mapview", "tracking"].includes(authStore.currentPath)) return;
	if (!mapStore.map) return;
	
	mapStore.currentVisibleLayers.forEach((layerName) => {
		const layerConfig = mapStore.mapConfigs[layerName];
		if (!layerConfig) return;
		
		const lastUpdate = mapStore.layerUpdateTime[layerName];
		const now = Date.now();

		if (
			!layerConfig.title.includes("擁擠程度") ||
			!lastUpdate ||
			now - new Date(lastUpdate).getTime() < 1.5 * 60 * 1000
		) {
			return;
		}

		if (mapStore.map.getLayer(layerName)) mapStore.map.removeLayer(layerName);
		if (mapStore.map.getSource(`${layerName}-source`)) mapStore.map.removeSource(`${layerName}-source`);

		if (layerConfig.source === "geojson") {
			mapStore.fetchLocalGeoJson(layerConfig);
		} else if (layerConfig.source === "raster") {
			mapStore.addRasterSource(layerConfig);
		}
	});
}

function chatbotBtnHandler() {
	isChatBoxShow.value = !isChatBoxShow.value;
}

function hideBtnClickHandler() {
	isChatBtnShow.value = false;
	isChatBoxShow.value = false;
}

// 監聽路徑，切換側邊欄與頁面標題
watch(
	() => route.path,
	(newPath) => {
		const pathName = newPath.split('/')[1] || 'dashboard';
		authStore.setCurrentPath(pathName);
		if (pathName === 'tracking') {
			contentStore.currentDashboard = {
				name: "清運服務即時追蹤",
				icon: "local_shipping",
				components: []
			};
		}
	},
	{ immediate: true }
);

// 原本處理 query 的 watch
watch(
	() => route.query,
	(query) => {
		boardIndex.value = query.index;
		board.value = updateBoardsMap.value.find((b) => b.id === boardIndex.value);
		frequency.value = board.value ? board.value.frequency : 600;
		isMappedToUpdateBoards.value = updateBoardsMap.value.some((b) => b.id === query.index);
		timeToUpdate.value = frequency.value;
	},
	{ immediate: true }
);

onBeforeMount(() => {
	authStore.initialChecks();
	let vh = window.innerHeight * 0.01;
	document.documentElement.style.setProperty("--vh", `${vh}px`);
	window.addEventListener("resize", () => {
		let vh = window.innerHeight * 0.01;
		document.documentElement.style.setProperty("--vh", `${vh}px`);
	});
});

onMounted(() => {
	const showInitialWarning = localStorage.getItem("initialWarning");
	if (!showInitialWarning && !window.location.pathname.includes("embed")) {
		dialogStore.showDialog("initialWarning");
	}
	chartTimer = setInterval(reloadChartData, 1000 * frequency.value);
	crowdingTimer = setInterval(reloadCrowdingChartData, 1000 * 60);
	timeTimer = setInterval(updateTimeToUpdate, 1000 * 5);
	mrtTimer = setInterval(reload3DMRTMapData, 1000 * 10);
});

onBeforeUnmount(() => {
	clearInterval(chartTimer);
	clearInterval(crowdingTimer);
	clearInterval(timeTimer);
	clearInterval(mrtTimer);
});
</script>

<template>
	<h1 style="color: red; position: fixed; top: 70px; left: 20px; z-index: 9999;">
  當前路徑：{{ authStore.currentPath }}
</h1>
  <div class="app-container">
	<NotificationBar />
	<NavBar v-if="authStore.currentPath !== 'embed'" />
	<div
	  v-if="
		authStore.currentPath === 'mapview' ||
		  authStore.currentPath === 'dashboard'
	  "
	  class="app-content"
	>
	  <SideBar />
	  <div class="app-content-main">
		<SettingsBar />
		<RouterView />
	  </div>
	</div>
	<div
	  v-else-if="authStore.currentPath === 'admin'"
	  class="app-content"
	>
	  <AdminSideBar />
	  <div class="app-content-main">
		<RouterView />
	  </div>
	</div>
	<div
	  v-else-if="authStore.currentPath === 'tracking'"
	  class="app-content"
	>
	  <TrackingSideBar />
	  <div class="app-content-main">
		<SettingsBar />
		<RouterView />
	  </div>
	</div>
	<div
	  v-else-if="authStore.currentPath.includes('component')"
	  class="app-content"
	>
	  <ComponentSideBar />
	  <div class="app-content-main">
		<RouterView />
	  </div>
	</div>
	<div v-else>
	  <router-view />
	</div>
	<InitialWarning />
	<LogIn />
	<div
	  v-if="
		['dashboard', 'mapview'].includes(authStore.currentPath) &&
		  !authStore.isMobile &&
		  !authStore.isNarrowDevice
	  "
	  class="app-update"
	>
	  <p>下次更新：{{ formattedTimeToUpdate }}</p>
	</div>
	<div class="chatbot-container">
	  <ChatBox
		v-if="isChatBoxShow"
		class="chatbox"
	  />
	  <div
		v-if="isChatBtnShow"
		class="chatbot-btn-area"
	  >
		<div class="hide-chat-btn">
		  <button @click="hideBtnClickHandler" />
		</div>
		<button
		  class="chatbot-btn"
		  @click="chatbotBtnHandler"
		>
		  <ChatBotIcon />
		</button>
	  </div>
	</div>
  </div>
</template>

<style scoped lang="scss">
/* 樣式部分保持不變 */
.app {
	&-container {
		max-width: 100vw;
		max-height: 100vh;
		max-height: calc(var(--vh) * 100);
	}

	&-content {
		width: 100vw;
		max-width: 100vw;
		height: calc(100vh - 60px);
		height: calc(var(--vh) * 100 - 60px);
		display: flex;

		&-main {
			width: 100%;
			display: flex;
			flex-direction: column;
		}
	}

	&-update {
		position: fixed;
		bottom: 0;
		right: 20px;
		color: white;
		opacity: 0.3;
		transition: opacity 0.3s;
		user-select: none;

		p {
			color: var(--color-complement-text);
		}

		&:hover {
			opacity: 1;
		}
	}
}

// Chatroom 樣式
.chatbot-container {
	position: fixed;
	bottom: 1.5rem; 
	right: 1.5rem;
	display: flex;
	align-items: flex-end;
	gap: 1rem; 
	z-index: 10;

	.chatbox {
		width: 400px;
		height: 500px;
		margin-bottom: 35px;
	}

	.chatbot-btn-area {
		position: relative;
		display: flex;
		flex-direction: column;
		.hide-chat-btn {
			margin-left: auto;
			button {
				font-size: 16px;
			}
		}
		.hide-chat-btn button::before {
			content: "–";
			font-weight: bold; 
			font-size: 20px; 
		}
		.chatbot-btn {
			width: 70px;
			height: 70px;
			display: flex;
			align-items: center;
			justify-content: center;
			border-radius: 50%;
			background-color: #3b82f6; 
			filter: brightness(1.5);
			transition: filter 0.2s;

			&:hover {
				filter: brightness(1);
			}
		}
	}
}

@media (max-width: 600px) {
	.chatbot-container {
		display: none;
	}
}
</style>