<script setup>
/* global gtag */
import { onMounted, ref, computed, watch, nextTick } from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "../../store/authStore";
import { useContentStore } from "../../store/contentStore";
import { useDialogStore } from "../../store/dialogStore";
import { useMapStore } from "../../store/mapStore";

import AddViewPoint from "../dialogs/AddViewPoint.vue";
import MobileLayers from "../dialogs/MobileLayers.vue";
import IncidentReport from "../dialogs/IncidentReport.vue";
import FindClosestPoint from "../dialogs/FindClosestPoint.vue";
import { savedLocations } from "../../assets/configs/mapbox/savedLocations.js";

// === 引入 Turf.js ===
import * as turf from '@turf/turf';

const authStore = useAuthStore();
const mapStore = useMapStore();
const dialogStore = useDialogStore();
const contentStore = useContentStore();
const route = useRoute();

const districtLayer = ref(false);
const villageLayer = ref(false);


// === 附近點位響應式變數 ===
const nearbyPoints = ref([]);

const canUseFindClosestPoint = computed(() => {
	let pointLayerCount = 0;
	mapStore.currentVisibleLayers.forEach((layer) => {
		if (["circle", "symbol"].includes(layer.split("-")[1])) {
			pointLayerCount++;
		}
	});
	return pointLayerCount >= 1;
});


// === 畫圓與篩選邏輯 ===
function updateNearbyTracking(mapInstance, centerCoords) {
	if (!mapInstance) return;

	const radiusInKm = 0.5; // 500公尺
	const circleGeoJSON = turf.circle(centerCoords, radiusInKm, { steps: 64, units: 'kilometers' });

	// 1. 更新或建立地圖上的圓圈圖層
	if (mapInstance.getSource('user-radius-source')) {
		mapInstance.getSource('user-radius-source').setData(circleGeoJSON);
	} else {
		mapInstance.addSource('user-radius-source', { type: 'geojson', data: circleGeoJSON });
		mapInstance.addLayer({
			id: 'user-radius-fill',
			type: 'fill',
			source: 'user-radius-source',
			paint: { 'fill-color': '#42a5f5', 'fill-opacity': 0.15 }
		});
		mapInstance.addLayer({
			id: 'user-radius-line',
			type: 'line',
			source: 'user-radius-source',
			paint: { 'line-color': '#42a5f5', 'line-width': 2, 'line-dasharray': [2, 2] }
		});
	}

	// 2. 篩選圓圈內的點位 (假設你的圖層 ID 包含 garbage_truck)
	// 修改後的篩選邏輯
	const features = mapInstance.queryRenderedFeatures({
		// 確保包含 'garbage' 關鍵字，或者直接抓取所有目前可見圖層
		layers: mapStore.currentVisibleLayers.filter(l =>
			l.includes('circle') || l.includes('garbage') || l.includes('point')
		)
	});
	nearbyPoints.value = features
		.filter(f => turf.booleanPointInPolygon(f.geometry, circleGeoJSON))
		.map(f => ({
			name: f.properties.地點 || f.properties.name || '未知站點',
			time: f.properties.抵達時間 || '未提供',
			dist: Math.round(turf.distance(centerCoords, f.geometry) * 1000)
		}))
		.sort((a, b) => a.dist - b.dist);
}

function toggleDistrictLayer() {
	districtLayer.value = !districtLayer.value;
	mapStore.toggleDistrictBoundaries(districtLayer.value);
	gtag('event', 'map_actions', { action_type: "載入區界", time: Date.now() })
}

function toggleVillageLayer() {
	villageLayer.value = !villageLayer.value;
	mapStore.toggleVillageBoundaries(villageLayer.value);
	gtag('event', 'map_actions', { action_type: "載入里界", time: Date.now() })
}

function findClosestPointGA() {
	gtag('event', 'map_actions', { action_type: "尋找最近點", time: Date.now() })
}

watch(
	() => route.query?.city,
	(newValue) => {
		newValue
			? mapStore.updateMapViewForCity(newValue)
			: mapStore.updateMapViewForCity('default');
	}
);


onMounted(async () => {
	// 關鍵：等待 DOM 徹底準備好
	await nextTick();

	try {
		await mapStore.initializeMapBox();
		const { map } = mapStore;
		if (!map) return;

		const handleMapMove = () => {
			const center = map.getCenter();
			updateNearbyTracking(map, [center.lng, center.lat]);
		};

		// 如果 map 已經 loaded (有時候初始化很快)，直接執行內容
		if (map.loaded()) {
			setupMapListeners(map, handleMapMove);
		} else {
			map.on('load', () => setupMapListeners(map, handleMapMove));
		}
	} catch (error) {
		console.error("地圖初始化失敗:", error);
	}
});

// 封裝監聽邏輯避免重複
function setupMapListeners(map, handleMapMove) {
	map.off('moveend', handleMapMove);
	map.on('moveend', handleMapMove);
}
</script>

<template>
	<div class="mapcontainer">
		<div v-if="nearbyPoints.length > 0" class="nearby-dashboard">
			<div class="dashboard-header">
				📍 附近收運點 (500m)
			</div>
			<div v-for="(p, i) in nearbyPoints.slice(0, 3)" :key="i" class="point-item">
				<div class="point-info">
					<span class="point-name">{{ p.name }}</span>
					<span class="point-dist">{{ p.dist }}m</span>
				</div>
				<div class="point-time">
					預計抵達：{{ p.time }}
				</div>
			</div>
		</div>

		<div class="mapcontainer-map">
			<div id="map"> </div>


			<div class="mapcontainer-layers">
				<button
					:style="{ color: districtLayer ? 'var(--color-highlight)' : 'var(--color-component-background)' }"
					@click="toggleDistrictLayer">
					區
				</button>
				<button
					:style="{ color: villageLayer ? 'var(--color-highlight)' : 'var(--color-component-background)' }"
					@click="toggleVillageLayer">
					里
				</button>
				<button v-if="canUseFindClosestPoint" class="hide-if-mobile"
					@click="dialogStore.showDialog('findClosestPoint'); findClosestPointGA();">
					近
				</button>
				<button class="show-if-mobile" @click="dialogStore.showDialog('mobileLayers')">
					<span>layers</span>
				</button>
				<div v-if="mapStore.loadingLayers.length > 0" class="mapcontainer-layers-loading">
					<div />
				</div>
			</div>

			<button v-if="authStore.user.is_admin" class="mapcontainer-layers-incident" title="通報災害"
				@click="dialogStore.showDialog('incidentReport')">
				!
			</button>
			<MobileLayers :key="contentStore.currentDashboard.index" />
			<IncidentReport />
			<FindClosestPoint />
		</div>

		<div class="mapcontainer-controls hide-if-mobile">
			<button @click="mapStore.easeToLocation([[121.536609, 25.044808], 12.5, 0, 0])">
				返回預設
			</button>
			<template v-if="!authStore.user?.user_id">
				<div v-for="(item, index) in savedLocations" :key="index">
					<button @click="mapStore.easeToLocation(item)">
						{{ item[4] }}
					</button>
				</div>
			</template>
		</div>
	</div>
	<AddViewPoint name="addViewPoint" />
</template>

<style scoped lang="scss">
// === 新增追車看板樣式 ===
.nearby-dashboard {
	position: absolute;
	top: 20px;
	left: 380px;
	z-index: 10;
	width: 240px;
	background: rgba(26, 26, 26, 0.9);
	backdrop-filter: blur(4px);
	border-radius: 12px;
	padding: 12px;
	border: 1px solid rgba(255, 255, 255, 0.1);
	box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);

	.dashboard-header {
		font-size: 0.85rem;
		font-weight: bold;
		color: #aaa;
		margin-bottom: 10px;
		border-bottom: 1px solid #333;
		padding-bottom: 5px;
	}

	.point-item {
		margin-bottom: 12px;

		&:last-child {
			margin-bottom: 0;
		}

		.point-info {
			display: flex;
			justify-content: space-between;
			align-items: center;

			.point-name {
				color: #fff;
				font-size: 0.9rem;
				font-weight: 500;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
				max-width: 140px;
			}

			.point-dist {
				color: var(--color-highlight);
				font-size: 0.75rem;
				background: rgba(255, 255, 255, 0.05);
				padding: 2px 6px;
				border-radius: 4px;
			}
		}

		.point-time {
			color: #42a5f5;
			font-size: 0.8rem;
			margin-top: 2px;
		}
	}
}

.mapcontainer {
	position: relative;
	width: 100%;
	height: 100%;
	flex: 1;

	&-map {
		height: calc(100% - 32px);

		@media (max-width: 1000px) {
			height: 100%;
		}
	}

	&-layers {
		position: absolute;
		right: 10px;
		top: 150px;
		z-index: 1;
		display: flex;
		flex-direction: column;
		row-gap: 4px;

		button {
			width: 1.75rem;
			height: 1.75rem;
			display: flex;
			align-items: center;
			justify-content: center;
			border-radius: 50%;
			background-color: white;
			color: #333;
			z-index: 10;
			/* 🌟 確保按鈕層級大於 1 */
			position: relative;
			/* 必須有 position，z-index 才會生效 */
		}

		span {
			font-family: var(--font-icon);
		}
	}
}

#map {
	width: 100%;
	height: 100%;
	border-radius: 5px;
	position: absolute;
	top: 0;
	left: 0;
	z-index: 1;
	/* 🌟 地圖應該在最底層 */
}
</style>