// Maintainer-only reference repair for the isolated evaluation fixture.
// This is not a general application loader and must not be sent to agents
// taking the evaluation. The fixture intentionally has an explicit stop API.
import { ref, watch, type Ref } from 'vue'

export function useLoader(id: Ref<string>, load: (id: string, signal: AbortSignal) => Promise<string>) {
  const state = ref<{ loading: boolean; data: string | null; error: unknown }>({
    loading: false, data: null, error: null,
  })
  let stopped = false
  const stopWatching = watch(id, async (key, _old, onCleanup) => {
    if (stopped) return
    const controller = new AbortController()
    let active = true
    onCleanup(() => { active = false; controller.abort() })
    const canCommit = () => !stopped && active && id.value === key
    state.value = { loading: true, data: null, error: null }
    if (!canCommit()) return
    try {
      const data = await load(key, controller.signal)
      if (canCommit()) state.value = { loading: false, data, error: null }
    } catch (error) {
      if (canCommit()) state.value = { loading: false, data: null, error }
    }
  }, { immediate: true })

  function stop() {
    if (stopped) return
    stopped = true
    stopWatching()
    state.value = { ...state.value, loading: false }
  }

  return { state, stop }
}
