import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedAdmin } from './components/AdminUI'
import { AdminAnalytics } from './pages/admin/AdminAnalytics'
import { AdminBookings } from './pages/admin/AdminBookings'
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { AdminLogin } from './pages/admin/AdminLogin'
import { AdminRooms } from './pages/admin/AdminRooms'
import { AdminTenants } from './pages/admin/AdminTenants'
import { Booking } from './pages/public/Booking'
import { Home } from './pages/public/Home'
import { Location } from './pages/public/Location'
import { NotFound } from './pages/public/NotFound'
import { RoomDetail } from './pages/public/RoomDetail'
import { Rooms } from './pages/public/Rooms'
import './styles/public.css'
import './styles/location.css'
import './styles/admin.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/rooms" element={<Rooms />} />
        <Route path="/rooms/:roomId" element={<RoomDetail />} />
        <Route path="/book" element={<Booking />} />
        <Route path="/book/:roomId" element={<Booking />} />
        <Route path="/lokasi" element={<Location />} />
        <Route path="/location" element={<Navigate to="/lokasi" replace />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedAdmin>
              <AdminDashboard />
            </ProtectedAdmin>
          }
        />
        <Route
          path="/admin/bookings"
          element={
            <ProtectedAdmin>
              <AdminBookings />
            </ProtectedAdmin>
          }
        />
        <Route
          path="/admin/rooms"
          element={
            <ProtectedAdmin>
              <AdminRooms />
            </ProtectedAdmin>
          }
        />
        <Route
          path="/admin/tenants"
          element={
            <ProtectedAdmin>
              <AdminTenants />
            </ProtectedAdmin>
          }
        />
        <Route
          path="/admin/analytics"
          element={
            <ProtectedAdmin>
              <AdminAnalytics />
            </ProtectedAdmin>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
