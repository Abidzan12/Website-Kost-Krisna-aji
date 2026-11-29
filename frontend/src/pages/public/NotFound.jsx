import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PageFrame } from '../../components/PageFrame'

export function NotFound() {
  return (
    <PageFrame>
      <section className="not-found">
        <h1>Halaman tidak ditemukan</h1>
        <p>
          Alamat yang Anda buka tidak tersedia atau sudah dipindahkan. Kembali ke beranda atau
          telusuri daftar kamar yang tersedia.
        </p>
        <div className="not-found-actions">
          <Link className="button primary" to="/">
            Kembali ke beranda <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link className="button secondary" to="/rooms">
            Lihat kamar
          </Link>
        </div>
      </section>
    </PageFrame>
  )
}
