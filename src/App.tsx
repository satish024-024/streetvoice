import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [version, setVersion] = useState<string>('')

  useEffect(() => {
    window.electronAPI.getAppVersion().then(setVersion)
  }, [])

  return (
    <div className="App">
      <header className="App-header">
        <h1>StreetVoice</h1>
        <p>Audio Announcement Generator</p>
        {version && <small>Version: {version}</small>}
      </header>
      <main className="App-main">
        <p>Application initialized successfully.</p>
        <p>Ready for feature integration.</p>
      </main>
    </div>
  )
}

export default App
