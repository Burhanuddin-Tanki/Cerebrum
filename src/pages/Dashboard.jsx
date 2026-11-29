import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

export default function Dashboard() {
  const navigate = useNavigate()

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/')
  }

  return (
    <div>
      <h1>Dashboard — coming in Epic 2</h1>
      <button onClick={handleLogout}>Log Out</button>
    </div>
  )
}
