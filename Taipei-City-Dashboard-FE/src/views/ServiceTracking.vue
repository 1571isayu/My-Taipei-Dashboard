<template>
	<div class="tracking-view">
		<template v-if="contentStore.currentDashboard">
			<TrackingSideBar />
			<MapContainer />
		</template>
		<div v-else class="loading-state">載入中...</div>
	</div>
</template>

<script setup>
import { onMounted } from "vue";
import TrackingSideBar from "../components/bars/TrackingSideBar.vue";
import MapContainer from "../components/map/MapContainer.vue";
import { useContentStore } from "../store/contentStore";

const contentStore = useContentStore();

onMounted(async () => {
	try {
		// 強制重新抓取 tracking 的資料
		await contentStore.setRouteParams("/mapview", "tracking", null);
	} catch (error) {
		console.error("載入追蹤頁面失敗:", error);
	}
});
</script>

<style scoped lang="scss">
.tracking-view {
	width: 100%;
	height: calc(100vh - 127px);
	display: flex;
	background-color: #1a1a1a;
}

.loading-state {
	width: 100%;
	height: 100%;
	display: flex;
	justify-content: center;
	align-items: center;
	color: #fff;
}
</style>
