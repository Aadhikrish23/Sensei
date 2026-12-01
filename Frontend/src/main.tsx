import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import './index.css'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { BrowserRouter } from "react-router-dom";
import AppToaster from "./components/AppToaster";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
      <BrowserRouter>
    <AuthProvider>
      <App />
      <AppToaster />
    </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
