import { useRegisterSW } from 'virtual:pwa-register/react'

// Shown when a new version of the app has been downloaded in the background
export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh) return null

  return (
    <div className="update-prompt" role="status">
      <span>A new version of Task Manager is ready.</span>
      <button type="button" className="btn btn-sm btn-primary" onClick={() => updateServiceWorker(true)}>
        Update
      </button>
      <button type="button" className="btn btn-sm btn-link" onClick={() => setNeedRefresh(false)}>
        Later
      </button>
    </div>
  )
}
