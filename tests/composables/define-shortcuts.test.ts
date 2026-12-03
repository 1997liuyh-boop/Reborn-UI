/* eslint test/no-import-node-test: off -- 使用 Node 内置测试运行器 */
import assert from 'node:assert/strict';
import { after, it } from 'node:test';
import { installDom, loadAppModule } from './harness';

const dom = installDom();
const { effectScope } = await import('vue');
const { defineShortcuts } = await loadAppModule<typeof import('../../app/composables/defineShortcuts')>('app/composables/defineShortcuts.ts');

after(() => dom.window.close());

const press = (key: string, init: KeyboardEventInit = {}) =>
  window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));

it('四个方向键都严格匹配 Shift 状态', () => {
  const calls: string[] = [];
  const scope = effectScope();
  scope.run(() => {
    const config: Record<string, () => void> = {};
    for (const direction of ['up', 'down', 'left', 'right']) {
      config[`arrow${direction}`] = () => calls.push(direction);
      config[`shift_arrow${direction}`] = () => calls.push(`shift+${direction}`);
    }
    defineShortcuts(config);
  });

  for (const direction of ['Up', 'Down', 'Left', 'Right']) {
    press(`Arrow${direction}`);
    press(`Arrow${direction}`, { shiftKey: true });
  }
  scope.stop();

  assert.deepEqual(calls, ['up', 'shift+up', 'down', 'shift+down', 'left', 'shift+left', 'right', 'shift+right']);
});

it('链式快捷键不区分大小写：大写锁定或按住 Shift 时同样匹配', () => {
  const calls: string[] = [];
  const scope = effectScope();
  scope.run(() => defineShortcuts({ 'g-h': () => calls.push('g-h') }));
  press('G', { shiftKey: true });
  press('H', { shiftKey: true });
  press('g');
  press('h');
  scope.stop();
  assert.deepEqual(calls, ['g-h', 'g-h']);
});

it('焦点变化不触发整表重新解析，输入框聚焦时按当时的焦点判断是否启用', async () => {
  const calls: string[] = [];
  const warnings: string[] = [];
  const originalWarn = console.warn;
  console.warn = (...args: unknown[]) => warnings.push(args.join(' '));
  const input = document.createElement('input');
  input.name = 'search';
  document.body.append(input);
  const scope = effectScope();
  try {
    scope.run(() => defineShortcuts({
      'k': () => calls.push('k'),
      'escape': { handler: () => calls.push('escape'), usingInput: 'search' },
      // 非法键名：解析时告警一次
      '-x': () => {},
    }));
    press('k');
    input.focus();
    await new Promise(resolve => setTimeout(resolve, 0));
    press('k');
    press('Escape');
    input.blur();
    await new Promise(resolve => setTimeout(resolve, 0));
    press('k');
    press('Escape');
  }
  finally {
    scope.stop();
    input.remove();
    console.warn = originalWarn;
  }
  assert.deepEqual(calls, ['k', 'escape', 'k'], '输入框聚焦时 k 被禁用、只在 name=search 的输入框里 escape 生效');
  assert.equal(warnings.filter(text => text.includes('-x')).length, 1, '焦点切换不会重新解析配置');
});

it('键名 space 匹配空格键，组合键里同样有效', () => {
  const calls: string[] = [];
  const stop = defineShortcuts({ space: () => calls.push('space'), ctrl_space: () => calls.push('ctrl+space') });
  press(' ');
  press(' ', { ctrlKey: true });
  stop();
  assert.deepEqual(calls, ['space', 'ctrl+space']);
});

it('layoutIndependent 下符号键与导航键也能匹配', () => {
  const calls: string[] = [];
  const stop = defineShortcuts({ 'ctrl_/': () => calls.push('slash'), 'home': () => calls.push('home') }, { layoutIndependent: true });
  press('/', { code: 'Slash', ctrlKey: true });
  press('Home', { code: 'Home' });
  stop();
  assert.deepEqual(calls, ['slash', 'home']);
});

it('在作用域之外调用时，返回的清理函数把焦点追踪的监听也一并摘掉', () => {
  const live = new Map<string, number>();
  const add = window.addEventListener.bind(window);
  const remove = window.removeEventListener.bind(window);
  window.addEventListener = ((type: string, ...rest: unknown[]) => {
    live.set(type, (live.get(type) ?? 0) + 1);
    return (add as (...args: unknown[]) => void)(type, ...rest);
  }) as typeof window.addEventListener;
  window.removeEventListener = ((type: string, ...rest: unknown[]) => {
    live.set(type, (live.get(type) ?? 0) - 1);
    return (remove as (...args: unknown[]) => void)(type, ...rest);
  }) as typeof window.removeEventListener;

  const stop = defineShortcuts({ a: () => {} });
  assert.ok((live.get('keydown') ?? 0) > 0);
  stop();
  window.addEventListener = add;
  window.removeEventListener = remove;
  assert.deepEqual([...live.values()].filter(count => count !== 0), [], '注册的监听全部成对移除');
});

it('按着 Ctrl 的按键不进链式序列，也打断按了一半的序列；Shift 照常放行', () => {
  const calls: string[] = [];
  const stop = defineShortcuts({ 'g-h': () => calls.push('g-h') });
  press('g', { ctrlKey: true });
  press('h', { ctrlKey: true });
  assert.deepEqual(calls, [], '按住 Ctrl 依次按 g、h 不应命中');
  press('g');
  press('Control', { ctrlKey: true });
  press('h');
  assert.deepEqual(calls, [], '中途按了修饰键，序列作废');
  press('G', { shiftKey: true });
  press('H', { shiftKey: true });
  assert.deepEqual(calls, ['g-h']);
  stop();
});

it('单键与链式首键相同时在解析期告警', () => {
  const warn = console.warn;
  const warnings: string[] = [];
  console.warn = (message: string) => { warnings.push(message); };
  const stop = defineShortcuts({ 'g': () => {}, 'g-h': () => {} });
  press('x');
  console.warn = warn;
  stop();
  assert.ok(warnings.some(message => message.includes('g-h')));
});

it('带 Shift 的单键与链式首键不冲突，不告警', () => {
  const warn = console.warn;
  const warnings: string[] = [];
  console.warn = (message: string) => { warnings.push(message); };
  const calls: string[] = [];
  const stop = defineShortcuts({ 'shift_g': () => calls.push('shift+g'), 'g-h': () => calls.push('g-h') });
  press('g');
  press('h');
  console.warn = warn;
  stop();
  assert.deepEqual(calls, ['g-h']);
  assert.deepEqual(warnings, []);
});
