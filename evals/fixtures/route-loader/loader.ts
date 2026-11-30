import { ref, watch, type Ref } from 'vue'

export function useLoader(id: Ref<string>, load: (id: string, signal: AbortSignal) => Promise<string>) {
  const state = ref<{ loading: boolean; data: string | null; error: unknown }>({
    loading: false, data: null, error: null,
  })
  const stop = watch(id, async (key) => {
    const controller = new AbortController()
    state.value = { loading: true, data: null, error: null }
    try {
      const data = await load(key, controller.signal)
      state.value = { loading: false, data, error: null }
    } catch (error) {
      state.value = { loading: false, data: null, error }
    }
  }, { immediate: true })
  return { state, stop }
}
