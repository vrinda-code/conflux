export default function Footer() {
  return (
    <footer className="footer">
      <span>© {new Date().getFullYear()} Conflux · Campus network for MAHE Bengaluru</span>
      <span>
        Map data ©{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          OpenStreetMap contributors
        </a>
      </span>
    </footer>
  )
}
