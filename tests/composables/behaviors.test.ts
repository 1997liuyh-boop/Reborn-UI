/* eslint test/no-import-node-test: off -- 使用 Node 内置测试运行器 */
import assert from 'node:assert/strict';
import { after, it } from 'node:test';
import { installDom, loadAppModule, wait } from './harness';

const dom = installDom();
const { effectScope, nextTick, shallowRef } = await import('vue');
const { computeVirtualRange, getFocusableElements, useDelayedToggle, useFocusTrap, useScrollIntoContainer, useTriggerKeydown, useTypeahead, useVirtualList } = await loadAppModule<
  typeof import('../../app/composables/useDelayedToggle')
  & typeof import('../../app/composables/useFocusTrap')
  & typeof import('../../app/composables/useScrollIntoContainer')
  & typeof import('../../app/composables/useTriggerKeydown')
  & typeof import('../../app/composables/useTypeahead')
  & typeof import('../../app/composables/useVirtualList')
>('tests/composables/fixtures/behaviors-entry.ts');

after(() => dom.window.close());

function key(target: Element, name: string, init: KeyboardEventInit = {}) {
  const event = new dom.window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

it('useVirtualList：只渲染可视区附近的行，偏移对齐到整行', () => {
  const count = shallowRef(1000);
  const list = useVirtualList({ count, itemHeight: 30, buffer: 2, fallbackViewport: 90 });
  assert.deepEqual(list.range.value, { start: 0, end: 7 }, '首屏：3 行可视 + 上下各 2 行缓冲的容量');
  assert.equal(list.totalHeight.value, 30000);

  list.setScrollTop(305);
  assert.deepEqual(list.range.value, { start: 8, end: 15 });
  assert.equal(list.offset.value, 240);

  // 同一行内的像素级滚动不触发重算
  const before = list.range.value;
  list.setScrollTop(329);
  assert.equal(list.range.value, before);
});

it('useVirtualList：数据变少时窗口不落在数据之外；行高变化后按原滚动距离重算', async () => {
  const count = shallowRef(1000);
  const itemHeight = shallowRef(30);
  const list = useVirtualList({ count, itemHeight, buffer: 0, gap: 4, fallbackViewport: 90 });
  assert.equal(list.totalHeight.value, 29996, '末行之后没有行间距');

  list.setScrollTop(15000);
  assert.equal(list.range.value.start, 500);
  count.value = 10;
  assert.deepEqual(list.range.value, { start: 6, end: 9 }, '截到最大可滚位置');

  count.value = 1000;
  itemHeight.value = 60;
  await nextTick();
  assert.equal(list.range.value.start, 250);

  list.setViewport(0);
  assert.equal(list.viewport.value, 90, '容器未显示时保留上一次的可视高度');
});

it('useVirtualList：enabled 为 false 时不裁剪；scrollTopFor 按对齐方式给出目标位置', () => {
  const enabled = shallowRef(false);
  const list = useVirtualList({ count: 100, itemHeight: 20, enabled, fallbackViewport: 100 });
  assert.deepEqual(list.range.value, { start: 0, end: 100 });
  assert.equal(list.offset.value, 0);
  enabled.value = true;
  assert.deepEqual(list.range.value, { start: 0, end: 13 });

  assert.equal(list.scrollTopFor(2), null, '已经可见');
  assert.equal(list.scrollTopFor(10), 120, '在下方：滚到刚好露出底边');
  assert.equal(list.scrollTopFor(10, { current: 400 }), 200, '在上方：对齐顶边');
  assert.equal(list.scrollTopFor(50, { align: 'center' }), 960);
  assert.equal(list.scrollTopFor(99, { align: 'start' }), 1900, '不超过最大可滚距离');
  assert.equal(list.scrollTopFor(10, { padding: 8 }), 128);
  assert.equal(list.scrollTopFor(99, { align: 'start', max: 1912 }), 1912, '传了 max 就以它为上限');
});

it('computeVirtualRange：与 useVirtualList 同一套口径的纯计算', () => {
  assert.deepEqual(
    computeVirtualRange({ count: 1000, itemHeight: 30, scrollTop: 305, viewport: 90, buffer: 2 }),
    { start: 8, end: 15, offset: 240, totalHeight: 30000 },
  );
  assert.deepEqual(computeVirtualRange({ count: 0, itemHeight: 30, scrollTop: 0, viewport: 90 }), { start: 0, end: 0, offset: 0, totalHeight: 0 });
  // 滚动距离超出数据范围时截到末尾
  assert.deepEqual(computeVirtualRange({ count: 10, itemHeight: 30, scrollTop: 9000, viewport: 90, buffer: 0, gap: 4 }), { start: 6, end: 9, offset: 180, totalHeight: 296 });
});

it('useDelayedToggle：到点才生效，新请求顶掉旧请求，作用域销毁后不再触发', async () => {
  const calls: boolean[] = [];
  const scope = effectScope();
  const toggle = scope.run(() => useDelayedToggle({ set: open => calls.push(open), openDelay: 20, closeDelay: () => 20 }))!;

  toggle.requestOpen();
  assert.equal(toggle.pending(), true);
  toggle.requestClose();
  assert.equal(toggle.pending(), false, '关闭请求顶掉了还没到点的打开');
  await wait(40);
  assert.deepEqual(calls, [false]);

  toggle.requestOpen(0);
  assert.deepEqual(calls, [false, true], '延时为 0 立即生效');
  assert.equal(toggle.pending(), undefined);

  toggle.requestClose();
  toggle.cancel();
  toggle.requestOpen();
  scope.stop();
  await wait(40);
  assert.deepEqual(calls, [false, true]);
});

it('useFocusTrap：Tab 在首尾之间循环，容器外的焦点被拉回，离开后归还焦点', () => {
  document.body.innerHTML = `
    <button id="outside">外部</button>
    <div id="panel" tabindex="-1">
      <button id="first">首</button>
      <button disabled>禁用</button>
      <input id="hidden" style="display: none">
      <span tabindex="-1">不可 Tab</span>
      <a id="last" href="#">尾</a>
    </div>`;
  const panel = document.getElementById('panel')!;
  const outside = document.getElementById('outside')!;
  const first = document.getElementById('first')!;
  const last = document.getElementById('last')!;
  assert.deepEqual(getFocusableElements(panel).map(element => element.id), ['first', 'last']);

  const enabled = shallowRef(true);
  const trap = useFocusTrap({ container: () => panel, enabled });
  outside.focus();
  trap.activate();
  assert.equal(document.activeElement, first);

  // 中间位置的 Tab 交还给浏览器
  assert.equal(trap.handleTab(key(panel, 'Tab')), false);
  last.focus();
  const forward = key(panel, 'Tab');
  assert.equal(trap.handleTab(forward), true);
  assert.equal(forward.defaultPrevented, true);
  assert.equal(document.activeElement, first);
  assert.equal(trap.handleTab(key(panel, 'Tab', { shiftKey: true })), true);
  assert.equal(document.activeElement, last);

  outside.focus();
  assert.equal(trap.handleFocusin({ target: outside } as unknown as FocusEvent), true);
  assert.equal(document.activeElement, first);

  enabled.value = false;
  last.focus();
  assert.equal(trap.handleTab(key(panel, 'Tab')), false, '停用后不接管');

  trap.deactivate();
  assert.equal(document.activeElement, outside);
  document.body.innerHTML = '';
});

it('useFocusTrap：容器内没有可聚焦元素时焦点落在容器自身', () => {
  document.body.innerHTML = '<div id="empty" tabindex="-1"><p>纯文本</p></div>';
  const panel = document.getElementById('empty')!;
  const trap = useFocusTrap({ container: () => panel });
  trap.activate();
  assert.equal(document.activeElement, panel);
  const event = key(panel, 'Tab');
  assert.equal(trap.handleTab(event), true);
  assert.equal(event.defaultPrevented, true);
  document.body.innerHTML = '';
});

it('useFocusTrap：祖先隐藏的控件不算可聚焦；capture 只记录不聚焦', () => {
  document.body.innerHTML = `
    <button id="opener">打开</button>
    <div id="panel" tabindex="-1">
      <button id="shown">可见</button>
      <div style="display: none"><button id="collapsed">收起的区块里</button></div>
    </div>`;
  const panel = document.getElementById('panel')!;
  const opener = document.getElementById('opener')!;
  const shown = document.getElementById('shown')!;
  assert.deepEqual(getFocusableElements(panel).map(element => element.id), ['shown']);

  const trap = useFocusTrap({ container: () => panel });
  opener.focus();
  trap.capture();
  assert.equal(document.activeElement, opener, 'capture 不移动焦点');
  // 记录之后、聚焦之前，面板里的控件自行拿走了焦点
  shown.focus();
  trap.focusFirst();
  trap.deactivate();
  assert.equal(document.activeElement, opener, '仍还给打开前的元素');
  document.body.innerHTML = '';
});

it('useVirtualList：小数行高下窗口起点与实际首行一致', () => {
  for (const [itemHeight, row] of [[33.3, 63], [34.2, 15], [36.6, 7], [31.9, 3]] as const) {
    const list = useVirtualList({ count: 1000, itemHeight, buffer: 0, fallbackViewport: 100 });
    // 取该行中点的滚动距离，换算回来就是这一行
    list.setScrollTop((row + 0.5) * itemHeight);
    assert.equal(list.range.value.start, row, `行高 ${itemHeight}`);
  }
});

it('useTypeahead：前缀匹配、同字符轮换、跳过不可选项、超时后重新开始', async () => {
  const labels = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry'];
  let current = -1;
  const typeahead = useTypeahead({ labels: () => labels, current: () => current, onMatch: (index) => { current = index; }, isDisabled: index => index === 2, timeout: 30 });

  assert.equal(typeahead.type('b'), 3, '跳过不可选的 Banana');
  typeahead.reset();
  current = -1;
  assert.equal(typeahead.type('a'), 0);
  assert.equal(typeahead.type('a'), 1, '连按同一个字符在匹配项之间轮换');
  assert.equal(typeahead.type('a'), 0);

  typeahead.reset();
  assert.equal(typeahead.type('a'), 1);
  assert.equal(typeahead.type('p'), 1, '多字符从当前项开始按前缀匹配');
  assert.equal(typeahead.type('r'), 1);
  assert.equal(typeahead.type('c'), 4, '前缀接不上时退回只看最新的字符');

  await wait(50);
  current = -1;
  assert.equal(typeahead.type('z'), -1);
  assert.equal(current, -1);
});

it('useTypeahead：只接管可打印字符，组合键与单独的空格不处理', () => {
  const hits: number[] = [];
  const typeahead = useTypeahead({ labels: () => ['New York', 'Paris'], onMatch: index => hits.push(index) });
  const event = (name: string, init: KeyboardEventInit = {}) => new dom.window.KeyboardEvent('keydown', { key: name, ...init });
  assert.equal(typeahead.onKeydown(event('ArrowDown')), false);
  assert.equal(typeahead.onKeydown(event('n', { ctrlKey: true })), false);
  assert.equal(typeahead.onKeydown(event(' ')), false, '没有在输入途中的空格留给确认选中');
  assert.equal(typeahead.onKeydown(event('n')), true);
  assert.equal(typeahead.onKeydown(event('e')), true);
  assert.equal(typeahead.onKeydown(event('w')), true);
  assert.equal(typeahead.onKeydown(event(' ')), true, '输入途中的空格算字符');
  assert.deepEqual(hits, [0, 0, 0, 0]);
});

it('useTriggerKeydown：收起时按展开键打开，展开时按 Esc 收起，其余按键不接管', () => {
  let open = false;
  const disabled = shallowRef(false);
  const onKeydown = useTriggerKeydown({ isOpen: () => open, open: () => { open = true; }, close: () => { open = false; }, disabled });
  const trigger = document.createElement('div');
  const inner = document.createElement('input');
  trigger.append(inner);
  document.body.append(trigger);
  const results: boolean[] = [];
  trigger.addEventListener('keydown', event => results.push(onKeydown(event as KeyboardEvent)));

  disabled.value = true;
  key(trigger, 'Enter');
  assert.equal(open, false, '禁用时不响应');
  disabled.value = false;

  assert.equal(key(trigger, 'a').defaultPrevented, false);
  const enter = key(trigger, 'Enter');
  assert.equal(open, true);
  assert.equal(enter.defaultPrevented, true);
  key(trigger, 'ArrowDown');
  assert.equal(open, true, '展开后方向键留给调用方');
  key(trigger, 'Escape');
  assert.equal(open, false);
  assert.deepEqual(results, [false, false, true, false, true]);
  trigger.remove();
});

it('useTriggerKeydown：selfOnly 忽略后代发出的展开键；openKeys / closeKeys 可改，Tab 收起时不拦默认行为', () => {
  let open = false;
  const onKeydown = useTriggerKeydown({ isOpen: () => open, open: () => { open = true; }, close: () => { open = false; }, selfOnly: true, openKeys: ['ArrowDown'], closeKeys: ['Escape', 'Tab'] });
  const trigger = document.createElement('div');
  const inner = document.createElement('input');
  trigger.append(inner);
  document.body.append(trigger);
  trigger.addEventListener('keydown', event => onKeydown(event as KeyboardEvent));

  key(inner, 'ArrowDown');
  assert.equal(open, false, '输入框里的按键不展开');
  key(trigger, 'Enter');
  assert.equal(open, false, 'Enter 不在 openKeys 里');
  key(trigger, 'ArrowDown');
  assert.equal(open, true);
  const tab = key(inner, 'Tab');
  assert.equal(open, false, '收起键不受 selfOnly 限制');
  assert.equal(tab.defaultPrevented, false);
  trigger.remove();
});

it('useScrollIntoContainer：只滚最近的滚动容器，已可见时不动', () => {
  const container = document.createElement('div');
  const item = document.createElement('div');
  container.append(item);
  document.body.append(container);
  container.style.overflowY = 'auto';
  // jsdom 不做布局，尺寸与位置手动给
  Object.defineProperties(container, {
    scrollHeight: { value: 1000 },
    clientHeight: { value: 100 },
    clientTop: { value: 0 },
    scrollWidth: { value: 100 },
    clientWidth: { value: 100 },
  });
  container.getBoundingClientRect = () => ({ top: 0, left: 0, width: 100, height: 100 }) as DOMRect;
  let itemTop = 250;
  item.getBoundingClientRect = () => ({ top: itemTop, left: 0, width: 100, height: 30 }) as DOMRect;

  const scope = effectScope();
  const { scrollIntoContainer } = scope.run(() => useScrollIntoContainer())!;
  scrollIntoContainer(item, { block: 'nearest', inline: 'nearest' });
  assert.equal(container.scrollTop, 180, '滚到刚好露出底边');

  itemTop = 40;
  scrollIntoContainer(item, { block: 'nearest', inline: 'nearest' });
  assert.equal(container.scrollTop, 180, '已完整可见时不滚');

  scrollIntoContainer(item, { block: 'start', inline: 'nearest' });
  assert.equal(container.scrollTop, 220);
  scope.stop();
  container.remove();
});
