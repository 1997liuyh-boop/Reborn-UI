/* eslint test/no-import-node-test: off -- 使用 Node 内置测试运行器 */
import assert from 'node:assert/strict';
import { after, it } from 'node:test';
import { installDom, loadAppModule, wait } from './harness';

const dom = installDom();
const { createApp, defineComponent, h, shallowRef } = await import('vue');
// 两个模块打进同一个包，才共用同一张登记表
const { createAgent, isAgentAction, onAgentAct, registerAgentTarget, useAgentTarget } = await loadAppModule<
  typeof import('../../app/lib/agent') & typeof import('../../app/composables/useAgentTarget')
>('tests/composables/fixtures/agent-entry.ts');
const { controlToField, createPlaygroundAgent, validateParam } = await loadAppModule<typeof import('../../app/components/common/play-ground/play-ground.agent')>('app/components/common/play-ground/play-ground.agent.ts');

after(() => dom.window.close());

it('登记的目标出现在 snapshot 里，同名目标自动加序号，注销后消失', () => {
  const agent = createAgent();
  const target = { id: 'panel', kind: 'demo', label: '面板', snapshot: () => ({ state: { open: true } }), actions: {} };
  const first = registerAgentTarget(target);
  const second = registerAgentTarget(target);
  assert.deepEqual([first.id, second.id], ['panel', 'panel#2']);
  assert.deepEqual(agent.query({ kind: 'demo' }).map(item => item.id), ['panel', 'panel#2']);
  assert.deepEqual(agent.snapshot()[0]!.state, { open: true });
  first.unregister();
  second.unregister();
  assert.equal(agent.query({ kind: 'demo' }).length, 0);
});

it('act 执行操作并返回最新状态；操作同步触发的回调里能认出来源是代理', async () => {
  let count = 0;
  const seen: boolean[] = [];
  const { unregister } = registerAgentTarget({
    id: 'counter',
    kind: 'demo',
    label: '计数器',
    snapshot: () => ({ state: { count } }),
    actions: {
      add: {
        description: '加一',
        run: () => {
          seen.push(isAgentAction());
          count++;
          return Promise.resolve().then(() => {
            seen.push(isAgentAction());
            return { count };
          });
        },
      },
      fail: { description: '总是失败', run: () => ({ error: '不行' }) },
    },
  });
  const agent = createAgent();
  const result = await agent.act('counter', 'add');
  assert.equal(result.ok, true);
  assert.deepEqual(result.ok && result.target.state, { count: 1 });
  assert.deepEqual(seen, [true, false], '标记只覆盖操作的同步部分');
  assert.equal(isAgentAction(), false);

  assert.deepEqual(await agent.act('counter', 'fail'), { ok: false, error: '不行' });
  assert.match((await agent.act('counter', 'nope') as { error: string }).error, /可用的操作：add、fail/);
  assert.match((await agent.act('missing', 'add') as { error: string }).error, /目标不存在/);
  unregister();
});

it('守卫可以取消代理的操作：实例级与应用级都生效，取消后操作不执行', async () => {
  let ran = 0;
  const { unregister } = registerAgentTarget({
    id: 'guarded',
    kind: 'demo',
    label: '受保护',
    snapshot: () => ({}),
    actions: { go: { description: '执行', run: () => { ran++; } } },
  });

  const details: string[] = [];
  const off = onAgentAct((detail) => {
    details.push(`${detail.source}:${detail.target.id}:${detail.action}`);
    if (detail.args.block) detail.cancel('不允许');
  });
  const agent = createAgent();
  assert.deepEqual(await agent.act('guarded', 'go', { block: true }), { ok: false, cancelled: true, error: '不允许' });
  assert.equal(ran, 0);
  assert.equal((await agent.act('guarded', 'go')).ok, true);
  assert.equal(ran, 1);
  assert.deepEqual(details, ['agent:guarded:go', 'agent:guarded:go']);
  off();

  const strict = createAgent({ onBeforeAct: () => false });
  assert.equal((await strict.act('guarded', 'go') as { cancelled?: boolean }).cancelled, true);
  assert.equal(ran, 1);
  unregister();
});

it('useAgentTarget：挂载后登记，label 随响应式值更新，enabled 关掉或卸载后注销', async () => {
  const title = shallowRef('初始');
  const enabled = shallowRef(true);
  const container = document.createElement('div');
  const app = createApp(defineComponent({
    setup() {
      useAgentTarget({ id: 'widget', kind: 'vue', label: () => title.value, enabled, snapshot: () => ({}), actions: {} });
      return () => h('i');
    },
  }));
  const agent = createAgent();
  assert.equal(agent.query({ kind: 'vue' }).length, 0, '挂载前不登记');
  app.mount(container);
  assert.equal(agent.query({ kind: 'vue' })[0]!.label, '初始');
  title.value = '改了';
  assert.equal(agent.query({ kind: 'vue' })[0]!.label, '改了');
  enabled.value = false;
  await wait();
  assert.equal(agent.query({ kind: 'vue' }).length, 0);
  enabled.value = true;
  await wait();
  assert.equal(agent.query({ kind: 'vue' }).length, 1);
  app.unmount();
  assert.equal(agent.query({ kind: 'vue' }).length, 0);
});

/** 演练场的几类控件 */
const CONTROLS = [{
  title: '基础属性',
  children: [
    { label: '尺寸', key: 'size', component: 'select' as const, props: { options: [{ label: 'SM', value: 'sm' }, { label: 'LG', value: 'lg' }, { label: '自定义', value: 56 }] } },
    { label: '禁用', key: 'disabled', component: 'checkbox' as const },
    { label: '数量', key: 'count', component: 'input-number' as const, props: { min: 1, max: 9 } },
    { label: '文案', key: 'text', component: 'input' as const },
    { label: '仅大号可用', key: 'extra', component: 'checkbox' as const },
  ],
}];

it('演练场字段：控件类型映射成字段类型，带上可选值与范围', () => {
  const [size, disabled, count] = CONTROLS[0]!.children;
  assert.deepEqual(controlToField(size!, 'sm', '基础属性'), {
    key: 'size',
    label: '尺寸',
    type: 'enum',
    value: 'sm',
    group: '基础属性',
    options: [{ label: 'SM', value: 'sm' }, { label: 'LG', value: 'lg' }, { label: '自定义', value: 56 }],
  });
  assert.equal(controlToField(disabled!, false, 'x').type, 'boolean');
  assert.deepEqual([controlToField(count!, 3, 'x').min, controlToField(count!, 3, 'x').max], [1, 9]);
});

it('演练场校验：按类型规整，不合法时说明可选值', () => {
  const [size, disabled, count, text] = CONTROLS[0]!.children;
  assert.deepEqual(validateParam(size!, 'lg'), { value: 'lg' });
  assert.deepEqual(validateParam(size!, '56'), { value: 56 }, '字符串形式的数字选项取回原值');
  assert.match((validateParam(size!, 'xl') as { error: string }).error, /"sm" \/ "lg" \/ 56/);
  assert.deepEqual(validateParam(disabled!, 'true'), { value: true });
  assert.ok('error' in validateParam(disabled!, 1));
  assert.deepEqual(validateParam(count!, '5'), { value: 5 });
  assert.match((validateParam(count!, 12) as { error: string }).error, /不能大于 9/);
  assert.deepEqual(validateParam(text!, 7), { value: '7' });
});

it('演练场操作：set_params 整批生效或整批不生效，隐藏的参数不能改，reset 恢复初值', async () => {
  const initial = { size: 'sm', disabled: false, count: 1, text: '按钮', extra: false };
  let model: Record<string, unknown> = { ...initial };
  const target = createPlaygroundAgent({
    componentName: () => 'RebornButton',
    controls: () => CONTROLS,
    isHidden: key => key === 'extra' && model.size !== 'lg',
    model: () => model,
    apply: async (patch) => { model = { ...model, ...patch }; },
    reset: async () => { model = { ...initial }; },
    code: () => `<RebornButton size="${model.size}" />`,
  });
  const { id, unregister } = registerAgentTarget({ id: 'playground:RebornButton', kind: 'playground', label: '演练场', ...target });
  const agent = createAgent();

  const before = agent.query({ id })[0]!;
  assert.deepEqual(before.fields!.map(field => field.key), ['size', 'disabled', 'count', 'text'], '隐藏的参数不列出');
  assert.deepEqual(before.state, { component: 'RebornButton', code: '<RebornButton size="sm" />' });

  const bad = await agent.act(id, 'set_params', { params: { size: 'lg', count: 99, nope: 1 } });
  assert.equal(bad.ok, false);
  assert.match((bad as { error: string }).error, /不能大于 9.*没有参数 nope/);
  assert.equal(model.size, 'sm', '有不合法的项时整批不写');
  assert.match((await agent.act(id, 'set_params', { params: { extra: true } }) as { error: string }).error, /当前被隐藏/);

  const good = await agent.act(id, 'set_params', { params: { size: 'lg', disabled: 'true' } });
  assert.equal(good.ok, true);
  assert.deepEqual([model.size, model.disabled], ['lg', true]);
  assert.ok(good.ok && good.target.fields!.some(field => field.key === 'extra'), '条件满足后隐藏的参数出现');

  assert.equal((await agent.act(id, 'reset')).ok, true);
  assert.deepEqual(model, initial);
  unregister();
});
