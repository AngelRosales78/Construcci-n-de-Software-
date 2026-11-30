import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import './terminal.css'
import './product.css'
import './editorial.css'
import './usability.css'
import './identity.css'
import './clarity.css'
import './findscore.css'
import './auth-layout.css'
import './motion.css'
import './interface.css'
import {initMotionPreference} from './utils/motionPreference'

initMotionPreference()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
