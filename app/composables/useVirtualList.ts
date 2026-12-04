import type { MaybeRefOrGetter } from "vue";
import { computed, shallowRef, toValue, watch } from "vue";

export interface VirtualListOptions {
  /** 总条数 */
  count: MaybeRefOrGetter<number>;
  /** 每行的步长（含行间距），单位 px；所有行必须等高 */
  itemHeight: MaybeRefOrGetter<number>;
  /** 可视区上下各多渲染的行数，缺省 4 */
  buffer?: MaybeRefOrGetter<number>;
  /** 行间距（px）；末行之后没有间距，总高度会扣掉一个 */
  gap?: MaybeRefOrGetter<number>;
  /** 为 false 时不裁剪，range 覆盖全部条目；缺省 true */
  enabled?: MaybeRefOrGetter<boolean>;
  /** 首次实测前的可视高度（px），缺省 240 */
  fallbackViewport?: number;
}

export interface VirtualRangeInput {
  /** 总条数 */
  count: number;
  /** 每行的步长（含行间距），单位 px */
  itemHeight: number;
  /** 滚动容器的 scrollTop */
  scrollTop: number;
  /** 可视高度（px） */
  viewport: number;
  /** 可视区上下各多渲染的行数，缺省 4 */
  buffer?: number;
  /** 行间距（px），缺省 0 */
  gap?: number;
}

/**
 * 虚拟窗口的纯计算：给定滚动距离与可视高度，算出渲染区间、窗口位移与占位高度。
 * 列数不固定、没法每个列表建一个 useVirtualList 实例时（如级联面板的各列）直接用它。
 */
export function computeVirtualRange(input: VirtualRangeInput) {
  const height = Math.max(1, input.itemHeight);
  return rangeFromRow({ ...input, itemHeight: height }, Math.floor(Math.max(0, input.scrollTop) / height));
}

/** 已知可视区首行行号时的区间计算；itemHeight 须已是不小于 1 的步长 */
function rangeFromRow(input: Omit<VirtualRangeInput, "scrollTop">, firstRow: number) {
  const count = Math.max(0, input.count);
  const height = input.itemHeight;
  const buffer = Math.max(0, input.buffer ?? 4);
  const totalHeight = count > 0 ? count * height - (input.gap ?? 0) : 0;
  // 数据变少而滚动事件尚未回报新位置时，按最大可滚距离截断，窗口才不会落在数据之外渲染成空白
  const maxRow = Math.floor(Math.max(0, totalHeight - input.viewport) / height);
  const row = Math.min(firstRow, maxRow);
  const start = Math.max(0, row - buffer);
  const end = Math.min(count, start + Math.ceil(input.viewport / height) + buffer * 2);
  return { start, end, offset: start * height, totalHeight };
}

export interface VirtualScrollTarget {
  /** nearest：已可见就不动；center：摆到可视区中间；start：对齐顶部 */
  align?: "nearest" | "center" | "start";
  /** 滚动容器当前的 scrollTop，缺省取最近一次 setScrollTop 记录的值 */
  current?: number;
  /** 列表上方的内边距（px），算位置时要加上 */
  padding?: number;
  /** 容器真实的最大滚动距离；列表下方还有内边距或其它内容时传入，缺省按 padding + 总高度 - 可视高度 */
  max?: number;
}

/**
 * 定高列表的虚拟窗口：按滚动距离算出该渲染哪一段，占位层用 totalHeight 撑出滚动条，窗口层按 offset 平移。
 * 只负责计算，不碰 DOM：滚动距离与可视高度由调用方通过 setScrollTop / setViewport 喂进来。
 */
export function useVirtualList(options: VirtualListOptions) {
  /** 可视区首行的行号：只在跨行时变化，像素级的滚动不会触发重算 */
  const row = shallowRef(0);
  const viewport = shallowRef(options.fallbackViewport ?? 240);
  /** 最近一次的滚动距离，行高变化时用来重算行号 */
  let rawScrollTop = 0;

  const step = () => Math.max(1, toValue(options.itemHeight));
  const enabled = () => toValue(options.enabled) !== false;

  /** 记录滚动距离；换算出的行号变了才写入响应式状态 */
  function setScrollTop(scrollTop: number) {
    rawScrollTop = Math.max(0, scrollTop);
    const next = Math.floor(rawScrollTop / step());
    if (row.value !== next) row.value = next;
  }

  /** 记录可视高度；0 或负数（容器还没显示）时保留上一次的值 */
  function setViewport(height: number) {
    if (height > 0 && height !== viewport.value) viewport.value = height;
  }

  /** scroll 事件处理函数：从事件目标读滚动距离 */
  function onScroll(event: Event) {
    const target = event.target as HTMLElement | null;
    if (target) setScrollTop(target.scrollTop);
  }

  /** 从滚动容器同时读可视高度与滚动距离，容器刚显示或尺寸变化后调用 */
  function measure(container: HTMLElement | null | undefined) {
    if (!container) return;
    setViewport(container.clientHeight);
    setScrollTop(container.scrollTop);
  }

  /** 列表换了一批数据时回到顶部；传入容器则连真实滚动位置一起归零 */
  function reset(container?: HTMLElement | null) {
    setScrollTop(0);
    if (container) container.scrollTop = 0;
  }

  // 行高变了，同一滚动距离对应的行号也变了
  watch(() => toValue(options.itemHeight), () => setScrollTop(rawScrollTop));

  // 直接用行号：同一行内的滚动不触发重算；也不把行号乘回像素再除，小数行高下那样会少算一行
  const windowState = computed(() => rangeFromRow({
    count: toValue(options.count),
    itemHeight: step(),
    viewport: viewport.value,
    buffer: toValue(options.buffer),
    gap: toValue(options.gap),
  }, row.value));

  const totalHeight = computed(() => windowState.value.totalHeight);

  /** 应当渲染的区间 [start, end) */
  const range = computed(() => {
    if (!enabled()) return { start: 0, end: Math.max(0, toValue(options.count)) };
    const { start, end } = windowState.value;
    return { start, end };
  });

  /** 窗口层相对占位层的偏移（px），始终对齐到整行 */
  const offset = computed(() => (enabled() ? windowState.value.offset : 0));

  /** 让第 index 行按指定方式可见所需的 scrollTop；已经可见、无需滚动时返回 null */
  function scrollTopFor(index: number, target: VirtualScrollTarget = {}): number | null {
    const height = step();
    const view = viewport.value;
    const current = target.current ?? rawScrollTop;
    const top = (target.padding ?? 0) + index * height;
    const max = target.max ?? Math.max(0, (target.padding ?? 0) + totalHeight.value - view);
    const clamp = (value: number) => Math.min(Math.max(0, value), max);

    if (target.align === "start") return clamp(top);
    if (target.align === "center") return clamp(top - view / 2 + height / 2);
    if (top < current) return clamp(top);
    if (top + height > current + view) return clamp(top + height - view);
    return null;
  }

  return { range, offset, totalHeight, viewport, setScrollTop, setViewport, onScroll, measure, reset, scrollTopFor };
}
