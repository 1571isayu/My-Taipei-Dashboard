<script setup>
import { ref } from "vue";
import { useMapStore } from "../../../store/mapStore";

const mapStore = useMapStore();

// 側邊欄收合狀態
const isExpanded = ref(true);

// 行政區列表
const districts = [
	"全臺北市", "大安區", "信義區", "中山區", "內湖區", 
	"文山區", "士林區", "北投區", "松山區", "南港區", 
	"萬華區", "大同區", "中正區"
];
const selectedDistrict = ref("全臺北市");

// 垃圾車類型篩選
const filters = ref({
	general: true,
	raw: true,
	recycle: true
});

function toggleExpand() {
	isExpanded.value = !isExpanded.value;
	// 如果縮放影響到地圖，觸發 resize
	setTimeout(() => {
		mapStore.resizeMap();
	}, 200);
}
</script>

<template>
	<div :class="{ 'trackingsidebar': true, 'collapsed': !isExpanded }">
		<button class="collapse-btn" @click="toggleExpand">
			<span>{{ isExpanded ? "keyboard_double_arrow_left" : "keyboard_double_arrow_right" }}</span>
		</button>

		<div v-if="isExpanded" class="content">
			<h2>清運服務追蹤</h2>
			
			<div class="stat-card">
				<p class="label">即時在線車輛</p>
				<p class="number">124 <span>輛</span></p>
			</div>

			<hr />

			<div class="section">
				<h3><span class="icon">location_on</span>行政區篩選</h3>
				<select v-model="selectedDistrict">
					<option v-for="d in districts" :key="d" :value="d">{{ d }}</option>
				</select>
			</div>

			<div class="section">
				<h3><span class="icon">filter_list</span>清運類型</h3>
				<div class="checkbox-group">
					<label>
						<input type="checkbox" v-model="filters.general" /> 
						<span>一般垃圾</span>
					</label>
					<label>
						<input type="checkbox" v-model="filters.raw" /> 
						<span>廚餘回收</span>
					</label>
					<label>
						<input type="checkbox" v-model="filters.recycle" /> 
						<span>資源回收</span>
					</label>
				</div>
			</div>
		</div>
	</div>
</template>

<style scoped lang="scss">
.trackingsidebar {
	width: 200px;
	min-width: 200px;
	height: 100%;
	background-color: var(--color-background);
	border-right: 1px solid var(--color-border);
	padding: 20px 15px;
	transition: all 0.3s ease;
	position: relative;
	user-select: none;

	&.collapsed {
		width: 45px;
		min-width: 45px;
		padding: 20px 5px;
		.content { display: none; }
	}

	.collapse-btn {
		position: absolute;
		right: -12px;
		top: 20px;
		background: var(--color-background);
		border: 1px solid var(--color-border);
		border-radius: 50%;
		width: 24px;
		height: 24px;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 10;
		span {
			font-family: var(--font-icon);
			font-size: 16px;
		}
	}

	h2 {
		color: var(--color-highlight);
		font-size: 1.1rem;
		margin-bottom: 20px;
	}

	.stat-card {
		background: var(--color-component-background);
		padding: 10px;
		border-radius: 8px;
		margin-bottom: 20px;
		.label { font-size: 0.8rem; color: var(--color-complement-text); }
		.number { 
			font-size: 1.5rem; 
			font-weight: bold; 
			span { font-size: 0.9rem; font-weight: normal; }
		}
	}

	hr { border: none; border-top: 1px solid var(--color-border); margin: 20px 0; }

	.section {
		margin-bottom: 25px;
		h3 {
			font-size: 0.9rem;
			margin-bottom: 10px;
			display: flex;
			align-items: center;
			.icon { font-family: var(--font-icon); margin-right: 5px; }
		}
		select {
			width: 100%;
			padding: 5px;
			background: var(--color-component-background);
			color: var(--color-normal-text);
			border: 1px solid var(--color-border);
			border-radius: 4px;
		}
		.checkbox-group {
			display: flex;
			flex-direction: column;
			gap: 10px;
			label {
				display: flex;
				align-items: center;
				font-size: 0.9rem;
				cursor: pointer;
				input { margin-right: 8px; }
			}
		}
	}
}
</style>