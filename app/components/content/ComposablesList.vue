<script setup lang="ts">
/**
 * ComposablesList —— MDC 块组件 `::composables-list{category="表单"}`
 *
 * 列出 /composables 下 frontmatter 的 category 等于给定值的文档页，渲染成卡片。
 * 数据取自内容集合，新增一篇文档页就会自动出现在对应分组里。
 */

interface Props {
  /** 只列出该分组（frontmatter 的 category） */
  category: string;
}

const props = defineProps<Props>();

/** frontmatter 里 navigation.badges 的一项，这里只用来标适用端 */
interface PlatformBadge {
  label: string;
  color?: string;
}

// 所有分组共用同一份查询结果：key 相同，一页里放多个实例也只查一次
const { data: pages } = await useAsyncData("composables-list", () =>
  queryCollection("docs")
    .where("path", "LIKE", "/composables/%")
    .select("path", "title", "description", "category", "navigation")
    .all(),
);

/** 以 use / define 开头的要在 setup 里调用；其余是调用即执行的工具函数 */
function kindOf(title: string) {
  return /^(?:use|define)[A-Z]/.test(title) ? "组合式函数" : "工具函数";
}

/** 适用端徽标：取自 navigation.badges，与侧栏显示的是同一份 */
function badgesOf(navigation: unknown): PlatformBadge[] {
  const badges = (navigation as { badges?: PlatformBadge[] } | null)?.badges;
  return Array.isArray(badges) ? badges : [];
}

const items = computed(() =>
  (pages.value ?? [])
    .filter((page) => page.category === props.category)
    .map((page) => ({
      path: page.path,
      title: page.title ?? "",
      description: page.description ?? "",
      kind: kindOf(page.title ?? ""),
      badges: badgesOf(page.navigation),
    }))
    .sort((a, b) => a.title.localeCompare(b.title)),
);
</script>

<template>
  <!-- not-prose：卡片是链接，不要正文里链接的下划线与主色 -->
  <div class="not-prose my-5 grid gap-3 sm:grid-cols-2">
    <NuxtLink
      v-for="item in items" :key="item.path" :to="item.path"
      class="group/card flex min-w-0 flex-col gap-2 rounded-xl border border-gray-3 bg-gray-1/80 p-4 no-underline backdrop-blur-sm
        transition-[border-color,box-shadow] duration-200 hover:border-gray-5 hover:shadow-[0_8px_24px_-16px_rgb(8_8_10/0.35)]
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
    >
      <div class="flex min-w-0 items-center gap-2">
        <span class="min-w-0 truncate font-mono text-[15px] font-semibold text-gray-10">{{ item.title }}</span>
        <span class="ml-auto flex shrink-0 items-center gap-1.5">
          <RebornBadge
            v-for="badge in item.badges" :key="badge.label" :label="badge.label" size="sm" variant="soft"
            :color="badge.color === 'success' ? 'success' : 'primary'"
          />
        </span>
      </div>

      <p class="m-0 line-clamp-3 text-sm leading-6 text-gray-8">
        {{ item.description }}
      </p>

      <div class="mt-auto flex items-center justify-between pt-1 text-xs text-gray-6">
        <span>{{ item.kind }}</span>
        <UIcon
          name="i-lucide-arrow-right"
          class="size-4 transition-[translate,color] duration-200 group-hover/card:translate-x-0.5 group-hover/card:text-gray-10 motion-reduce:transition-none"
        />
      </div>
    </NuxtLink>
  </div>
</template>
