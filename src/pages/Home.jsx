import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <div>
      <h1>Cerebrum</h1>
      <p>Smart quiz and performance analyzer for B.Tech CS/IT students.</p>
      <nav>
        <Link to="/login">Log In</Link>
        {' · '}
        <Link to="/signup">Sign Up</Link>
      </nav>
    </div>
  )
}
