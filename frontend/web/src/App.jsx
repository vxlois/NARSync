import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminApp from './AdminApp'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
