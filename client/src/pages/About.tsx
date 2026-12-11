export default function About() {
  return (
    <div className="page narrow">
      <header className="page-header">
        <p className="eyebrow">ABOUT</p>
        <h1>A connected campus.</h1>
      </header>

      <p className="prose">
        Conflux brings campus navigation, shared resources and an AI guide into one place for MAHE Bengaluru.
        Find a building, get a walking route, check what's open, and book a shuttle seat, a bike or an EV
        charging slot.
      </p>

      <h2>How it works</h2>
      <ul className="prose-list">
        <li>Maps and walking routes use OpenStreetMap data.</li>
        <li>Locations, resources, bookings and alerts live in MongoDB behind an Express API.</li>
        <li>The assistant answers from the live campus data, so it reflects what is open and free right now.</li>
        <li>Admins manage availability, post alerts and fine-tune pin positions from the Operations page.</li>
      </ul>

      <h2>Built with</h2>
      <p className="prose">MongoDB · Express · React · Node.js · TypeScript · Leaflet · OpenStreetMap · Claude</p>
    </div>
  )
}
