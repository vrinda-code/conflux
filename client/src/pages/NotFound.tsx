import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="page-message">
      <h2>Page not found</h2>
      <p>That route doesn't exist on the Conflux network.</p>
      <Link to="/" className="btn btn-dark">Back home</Link>
    </div>
  )
}
