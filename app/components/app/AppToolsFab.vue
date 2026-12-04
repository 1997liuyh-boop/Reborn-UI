<script setup lang="ts">
/**
 * AppToolsFab —— 桌面端左下角的工具悬浮菜单（Ask AI / 主题色 / 明暗模式 / GitHub）
 *
 * 向右展开、可拖拽（松手吸附左右边缘，靠右时组件自动改为向左展开）。
 * 像素风：clip-path 切出阶梯角，内描边随之断在角上；投影是错开 3px 的同形色块，
 * 不用 filter: drop-shadow——祖先带 filter 会成为背景滤镜的根，毛玻璃就只能模糊到它自己。
 */
import RebornFab from "~/components/reborn/ui/reborn-fab/RebornFab.vue";

interface Props {
  /** GitHub 仓库地址，为空时不显示该项 */
  githubUrl?: string;
}

const props = defineProps<Props>();

const open = shallowRef(false);

const { isEnabled: isAssistantEnabled, toggle: toggleAssistant } = useAssistant();
const colorMode = useColorMode();
const isDark = computed(() => colorMode.value === "dark");

function onAssistant() {
  open.value = false;
  toggleAssistant();
}

function onToggleColorMode() {
  colorMode.preference = isDark.value ? "light" : "dark";
}

/** 点到菜单与色块浮层以外的地方时收起 */
function onDocumentPointerDown(event: PointerEvent) {
  if (!open.value) return;
  const target = event.target as Element | null;
  if (target?.closest("[data-app-tools-fab], .app-theme-picker-content")) return;
  open.value = false;
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") open.value = false;
}

onMounted(() => {
  document.addEventListener("pointerdown", onDocumentPointerDown, true);
  document.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onDocumentPointerDown, true);
  document.removeEventListener("keydown", onKeydown);
});

/** 拖拽与吸边后仍与视口四边保持 80px，和初始位置同一口径 */
const GAP = { top: 80, right: 80, bottom: 80, left: 80 };
</script>

<template>
  <RebornFab
    v-model="open"
    data-app-tools-fab
    position="left-bottom"
    :left="80"
    :bottom="80"
    direction="right"
    draggable
    :gap="GAP"
    :z-index="60"
    :ui="{ root: 'max-lg:hidden', actions: 'app-tools-fab-panel gap-1.5 p-1.5' }"
  >
    <template #trigger="{ isActive }">
      <span class="pixel-btn-wrap">
        <span v-if="!isActive" class="pixel-shadow" />
        <span
          class="pixel-glass bg-gray-1 size-12"
          role="button"
          tabindex="0"
          :aria-expanded="isActive"
          aria-label="站点工具（可拖动）"
          title="站点工具（可拖动）"
          @keydown.enter.prevent="open = !open"
          @keydown.space.prevent="open = !open"
        >
          <Icon :name="isActive ? 'lucide:x' : 'lucide:layout-grid'" class="size-5" />
        </span>
      </span>
    </template>

    <!-- 操作项：自左向右排列，第一项紧挨触发按钮 -->
    <span v-if="isAssistantEnabled" class="pixel-btn-wrap">
      <button type="button" class="pixel-glass size-10" aria-label="Ask AI" @click="onAssistant">
        <Icon name="lucide:sparkles" class="size-4.5" />
      </button>
      <span class="pixel-label">Ask AI</span>
    </span>

    <span class="pixel-btn-wrap">
      <AppThemePicker placement="top">
        <template #trigger="{ open: pickerOpen }">
          <button type="button" class="pixel-glass bg-gray-1 size-10" :class="{ 'is-on': pickerOpen }" aria-label="切换主题颜色">
            <Icon name="lucide:palette" class="size-4.5" />
          </button>
        </template>
      </AppThemePicker>
      <span class="pixel-label">主题色</span>
    </span>

    <span class="pixel-btn-wrap">
      <button
        type="button" class="pixel-glass bg-gray-1 size-10" :aria-label="isDark ? '切换到浅色模式' : '切换到深色模式'"
        @click="onToggleColorMode"
      >
        <Icon :name="isDark ? 'lucide:moon' : 'lucide:sun'" class="size-4.5" />
      </button>
      <span class="pixel-label">{{ isDark ? "深色" : "浅色" }}</span>
    </span>

    <span v-if="props.githubUrl" class="pixel-btn-wrap">
      <a
        :href="props.githubUrl" target="_blank" rel="noopener" class="pixel-glass bg-gray-1 size-10" aria-label="GitHub"
        @click="open = false"
      >
        <Icon name="simple-icons:github" class="size-4.5" />
      </a>
      <span class="pixel-label">GitHub</span>
    </span>
  </RebornFab>
</template>

<style scoped>
.pixel-btn-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

/* 错开 3px 的硬投影：外层只有按钮占位（标签是绝对定位），铺满外层即与按钮同形同大 */
.pixel-shadow {
  position: absolute;
  inset: 0;
  translate: 3px 3px;
  background: color-mix(in oklab, var(--ui-text-highlighted) 28%, transparent);
  pointer-events: none;
}

.pixel-glass {
  position: relative;
  display: grid;
  place-items: center;
  cursor: pointer;
  color: var(--ui-text-highlighted);
  /* bg-gray-2/80：底下的页面内容只透出模糊的色块，读不出字 */
  background: color-mix(in oklab, var(--color-gray-2) 80%, transparent);
  backdrop-filter: blur(14px) saturate(1.6);
  /* 外圈像素描边 + 左上高光，台阶角处自然断开 */
  box-shadow:
    inset 0 0 0 2px color-mix(in oklab, var(--ui-text-highlighted) 22%, transparent),
    inset 3px 3px 0 0 color-mix(in oklab, white 14%, transparent);
  transition: background-color 150ms, color 150ms, translate 120ms steps(2);
}

.pixel-glass:hover,
.pixel-glass.is-on {
  color: var(--color-primary);
  background: color-mix(in oklab, var(--color-primary) 16%, color-mix(in oklab, var(--color-gray-2) 80%, transparent));
}

/* 按下时向投影方向沉 2 个像素，像素风的按键反馈 */
.pixel-glass:active {
  translate: 2px 2px;
}

.pixel-glass:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 3px;
}

/* 悬停时在按钮上方弹出的等宽小标签：横排展开时放右侧会压住下一个按钮 */
.pixel-label {
  position: absolute;
  bottom: calc(100% + 12px);
  left: 50%;
  padding: 2px 6px;
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
  color: var(--ui-text-highlighted);
  background: color-mix(in oklab, var(--color-gray-2) 92%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--ui-text-highlighted) 25%, transparent);
  opacity: 0;
  translate: -50% 4px;
  pointer-events: none;
  transition: opacity 120ms, translate 120ms steps(2);
}

.pixel-btn-wrap:hover > .pixel-label {
  opacity: 1;
  translate: -50% 0;
}
</style>

<style>
/*
 * 像素阶梯角：每个角切两级台阶，台阶边长 --px。
 * 动作面板（app-tools-fab-panel）由 RebornFab 渲染、不带本组件的 scoped 标记，所以这一段不加 scoped。
 */
[data-app-tools-fab] .pixel-glass,
[data-app-tools-fab] .pixel-shadow,
.app-tools-fab-panel::before {
  --px: 3px;
  clip-path: polygon(
    0 calc(var(--px) * 2), var(--px) calc(var(--px) * 2), var(--px) var(--px), calc(var(--px) * 2) var(--px), calc(var(--px) * 2) 0,
    calc(100% - var(--px) * 2) 0, calc(100% - var(--px) * 2) var(--px), calc(100% - var(--px)) var(--px), calc(100% - var(--px)) calc(var(--px) * 2), 100% calc(var(--px) * 2),
    100% calc(100% - var(--px) * 2), calc(100% - var(--px)) calc(100% - var(--px) * 2), calc(100% - var(--px)) calc(100% - var(--px)), calc(100% - var(--px) * 2) calc(100% - var(--px)), calc(100% - var(--px) * 2) 100%,
    calc(var(--px) * 2) 100%, calc(var(--px) * 2) calc(100% - var(--px)), var(--px) calc(100% - var(--px)), var(--px) calc(100% - var(--px) * 2), 0 calc(100% - var(--px) * 2)
  );
}

/*
 * 展开后的底板：bg-gray-2/80 + 模糊，盖住按钮之间与身后的页面内容。
 * 画在伪元素上：clip-path 写在面板本身会把探出面板的悬停标签一起裁掉。
 * 面板自带 transform，自成层叠上下文，z-index: -1 只会落到按钮后面、不会沉到页面底下。
 */
.app-tools-fab-panel::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: color-mix(in oklab, var(--color-gray-2) 80%, transparent);
  backdrop-filter: blur(16px) saturate(1.4);
  box-shadow: inset 0 0 0 2px color-mix(in oklab, var(--ui-text-highlighted) 18%, transparent);
}
</style>
