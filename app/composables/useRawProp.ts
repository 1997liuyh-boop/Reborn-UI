import { getCurrentInstance, onBeforeUpdate, shallowRef } from "vue";

const hasOwn = (target: object, key: string) => Object.prototype.hasOwnProperty.call(target, key);

/**
 * 读取调用方是否显式传入某个属性（包括显式传 undefined）以及传入的原始值，组件默认值不参与。
 * 与 UniApp 端 composables/useRawProp 同名同义、返回值一致；Web 端 vnode.props 随父级更新，
 * 在 onBeforeUpdate 里刷新即可。两个 ref 写入相同的值不会触发依赖。
 */
export function useRawProp(name: string) {
    const instance = getCurrentInstance();
    const hyphenated = name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
    /** 调用方是否写了这个属性 */
    const present = shallowRef(false);
    /** 调用方传入的原始值，未传时为 undefined */
    const value = shallowRef<unknown>();
    function refresh() {
        const raw: Record<string, unknown> = instance?.vnode.props ?? {};
        const key = hasOwn(raw, name) ? name : hyphenated;
        present.value = hasOwn(raw, key);
        value.value = raw[key];
    }
    refresh();
    if (instance) onBeforeUpdate(refresh);
    return { present, value, refresh };
}
