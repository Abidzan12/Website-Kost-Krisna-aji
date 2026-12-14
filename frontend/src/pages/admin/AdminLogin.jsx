import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BedDouble } from 'lucide-react'
import { api, apiMessage } from '../../api'
import { Alert } from '../../components/Alert'

export function AdminLogin() {
  const navigate = useNavigate()
  const isDev = Boolean(import.meta.env.DEV)
  const [form, setForm] = useState(
    isDev ? { username: 'admin', password: 'admin123' } : { username: '', password: '' },
  )
  const [state, setState] = useState({ loading: false, error: '' })

  const submit = async (event) => {
    event.preventDefault()
    setState({ loading: true, error: '' })
    try {
      const response = await api.post('/auth/login', form)
      localStorage.setItem('kka_admin_token', response.data.data.token)
      navigate('/admin/dashboard')
    } catch (error) {
      setState({
        loading: false,
        error: error.response
          ? apiMessage(error)
          : 'Backend tidak terhubung. Jalankan backend di port 3001 dan pastikan database aktif.',
      })
    }
  }

  return (
    <div className="admin-auth">
      <Link className="brand" to="/">
        <span className="brand-mark">
          <BedDouble size={20} aria-hidden="true" />
        </span>
        <span>
          Kost Krisna Aji
          <small>Area pengelola</small>
        </span>
      </Link>

      <form className="admin-login-card" onSubmit={submit}>
        <h1>Masuk ke area pengelola</h1>
        <p>Kelola ketersediaan kamar, pengajuan survei atau booking, dan penyewa aktif.</p>
        {state.error && <Alert>{state.error}</Alert>}

        <label htmlFor="admin-username">
          Username
          <input
            id="admin-username"
            value={form.username}
            onChange={(event) => setForm({ ...form, username: event.target.value })}
            required
          />
        </label>

        <label htmlFor="admin-password">
          Password
          <input
            id="admin-password"
            type="password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            required
          />
        </label>

        <button type="submit" className="button primary" disabled={state.loading}>
          {state.loading ? 'Memeriksa kredensial...' : 'Masuk ke dashboard'}{' '}
          {!state.loading && <ArrowRight size={17} aria-hidden="true" />}
        </button>

        <Link className="button secondary" to="/">
          <ArrowLeft size={17} aria-hidden="true" />
          Kembali ke beranda
        </Link>

        {isDev && <small className="demo-note">Akun demo lokal: admin / admin123</small>}
      </form>
    </div>
  )
}
