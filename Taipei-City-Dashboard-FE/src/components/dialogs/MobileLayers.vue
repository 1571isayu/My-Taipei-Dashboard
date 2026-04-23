<script setup>
import { computed } from "vue";
import { useDialogStore } from "../../store/dialogStore";
import { useContentStore } from "../../store/contentStore";

import MobileLayerTab from "../utilities/miscellaneous/MobileLayerTab.vue";

const dialogStore = useDialogStore();
const contentStore = useContentStore();

/**
 * 修復 Computed 報錯：確保所有路徑都有回傳值 (return)
 * 同時使用可選鏈 ?. 防止 contentStore.currentDashboard 為空時崩潰
 */
const filteredMapLayers = computed(() => {
    const components = contentStore.currentDashboard?.components;

    // 如果組件不存在，直接回傳空陣列，避免 Vue 計算出錯
    if (!components) {
        return [];
    }

    // 過濾出含有地圖設定的組件
    return components.filter((item) => {
        return (
            item.map_config &&
            Array.isArray(item.map_config) &&
            item.map_config.length > 0
        );
    });
});
</script>

<template>
    <Teleport to="body">
        <div :class="{
            dialogcontainer: true,
            'show-dialog-animation': dialogStore.dialogs.mobileLayers === true,
        }">
            <div class="dialogcontainer-background" @click="dialogStore.hideAllDialogs" />
            <div class="dialogcontainer-dialog">
                <div class="mobilelayers">
                    <div v-if="contentStore.currentDashboard?.index?.includes('map-layers')">
                        <MobileLayerTab v-for="item in contentStore.currentDashboard?.components"
                            :key="`map-layer-${item.index}`" :content="item" />
                    </div>

                    <div v-else-if="filteredMapLayers.length !== 0">
                        <MobileLayerTab v-for="item in filteredMapLayers" :key="item.index" :content="item" />
                        <div class="divider">
                            <h2>基本圖層</h2>
                        </div>
                        <MobileLayerTab v-for="item in contentStore.mapLayers" :key="`map-layer-${item.index}`"
                            :content="item" />
                    </div>

                    <div v-else>
                        <h2>基本圖層</h2>
                        <MobileLayerTab v-for="item in contentStore.mapLayers" :key="`map-layer-${item.index}`"
                            :content="item" />
                    </div>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<style scoped lang="scss">
.dialogcontainer {
    width: 100vw;
    height: 100vh;
    height: calc(var(--vh) * 100);
    position: fixed;
    top: 0;
    left: 0;
    opacity: 0;
    z-index: -1;
    pointer-events: none;
    /* 平時不擋住地圖點擊 */

    &-dialog {
        width: fit-content;
        height: fit-content;
        position: absolute;
        left: 16px;
        top: 135px;
        padding: var(--font-m) 11px var(--font-m) var(--font-m);
        border: solid 1px var(--color-border);
        border-radius: 5px;
        background-color: rgb(30, 30, 30);
        transform: translateY(0);
    }

    &-background {
        width: 100vw;
        height: 100vh;
        position: absolute;
        top: 0;
        left: 0;
        background-color: rgba(0, 0, 0, 0.5);
    }
}

.mobilelayers {
    width: 80px;
    max-height: 350px;
    padding: 0;
    overflow-y: auto;

    div {
        display: grid;
    }

    .divider {
        margin-top: 12px;
        border-top: 1px solid var(--color-border);
        padding-top: 8px;
    }

    h2 {
        margin-bottom: 8px;
        font-size: 0.8rem;
        color: #aaa;
    }
}

.show-dialog-animation {
    opacity: 1;
    z-index: 10;
    pointer-events: auto;
    /* 顯示時才允許點擊 */
    animation: opacity-transition 0.3s ease;

    .dialogcontainer-dialog {
        animation: transform-transition 0.3s ease;
    }
}

@keyframes opacity-transition {
    0% {
        opacity: 0;
    }

    100% {
        opacity: 1;
    }
}

@keyframes transform-transition {
    0% {
        transform: translateY(-2.25rem);
    }

    100% {
        transform: translateY(0);
    }
}
</style>