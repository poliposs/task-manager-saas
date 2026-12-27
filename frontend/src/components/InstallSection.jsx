import { Download, Share, SquarePlus } from 'lucide-react'
import { useInstallPrompt } from '../hooks/useInstallPrompt'

// Explains how to put the app on the home screen, depending on the device
export default function InstallSection() {
  const { canPrompt, installed, ios, promptInstall } = useInstallPrompt()

  if (installed) {
    return <p className="muted mb-0">You're using the installed app.</p>
  }

  if (canPrompt) {
    return (
      <>
        <p className="muted">Add Task Manager to your home screen. It opens full screen and works offline.</p>
        <button type="button" className="btn btn-primary" onClick={promptInstall}>
          <Download size={18} aria-hidden="true" /> Install app
        </button>
      </>
    )
  }

  if (ios) {
    return (
      <ol className="install-steps">
        <li>
          Tap <Share size={16} aria-label="Share" className="inline-icon" /> <strong>Share</strong> in Safari's toolbar.
        </li>
        <li>
          Choose <SquarePlus size={16} aria-hidden="true" className="inline-icon" /> <strong>Add to Home Screen</strong>.
        </li>
        <li>Tap <strong>Add</strong>. Task Manager appears with your other apps.</li>
      </ol>
    )
  }

  return (
    <p className="muted mb-0">
      Open this page in Chrome or Edge on your phone, then choose <strong>Install app</strong> or{' '}
      <strong>Add to Home screen</strong> from the browser menu.
    </p>
  )
}
