export default function AdminPanel() {
  return (
    <div style={{ minHeight: '100vh', padding: '2rem 1rem' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <span className="logo">⚡ Cerebrum Admin</span>
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛠️</div>
          <h2 style={{ fontSize: '1.4rem', marginBottom: '0.5rem' }}>Admin Panel coming in Epic 4</h2>
          <p style={{ color: 'var(--muted)' }}>
            Question bank CRUD and student records will appear here.
          </p>
        </div>
      </div>
    </div>
  )
}
