import { useMemo, useState } from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import {
  ArrowDownUp, ArrowLeft, ArrowRight, Backpack, CalendarDays, Check, CheckCircle2,
  Compass, Download, Globe2, Heart, MapPin, Menu, Moon, Pencil, Plus, Search, ShieldCheck,
  Sparkles, Sun, Trash2, Wallet, X,
} from 'lucide-react'
import {
  Cell, Pie, PieChart, ResponsiveContainer, Tooltip,
} from 'recharts'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { usePlanner } from './context/PlannerContext.jsx'

const currencyRates = { USD: 1, EUR: 0.92, GBP: 0.79, INR: 83.1, JPY: 149.7 }
const money = (amount, currency) => {
  let selectedCurrency = currency
  if (!selectedCurrency && typeof window !== 'undefined') {
    try { selectedCurrency = JSON.parse(localStorage.getItem('travelmate:v1') || '{}').user?.currency } catch { selectedCurrency = 'USD' }
  }
  const code = currencyRates[selectedCurrency] ? selectedCurrency : 'USD'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: code, maximumFractionDigits: 0 }).format((Number(amount) || 0) * currencyRates[code])
}
const formatDate = (date) => date ? new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Dates to be decided'
const categories = ['All places', 'Beach', 'Culture', 'Nature', 'City', 'Mountains']
const chartColors = ['#74b27b', '#facf55', '#e96950', '#a8c6df', '#c4a8d7']

function Toast() {
  const { toast } = usePlanner()
  if (!toast) return null
  return <div className={`toast ${toast.type === 'error' ? 'toast-error' : ''}`} role="status">
    {toast.type === 'error' ? <X size={17} /> : <CheckCircle2 size={17} />}{toast.message}
  </div>
}

function Navbar() {
  const { user, darkMode, setDarkMode } = usePlanner()
  const [open, setOpen] = useState(false)
  const links = [['Dashboard', '/dashboard'], ['Explore', '/explore'], ['My trips', '/trips'], ['Wishlist', '/wishlist'], ['Journal', '/journal']]
  return <header className="topbar">
    <div className="nav-inner">
      <Link to="/" className="brand" onClick={() => setOpen(false)}>
        <span className="brand-mark"><Compass size={21} strokeWidth={2.2} /></span>
        <span>travelmate<span className="brand-period">.</span></span>
      </Link>
      <button className="mobile-menu icon-button" aria-label="Toggle navigation" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      <nav className={`nav-links ${open ? 'nav-open' : ''}`} aria-label="Main navigation">
        {links.map(([label, path]) => <Link key={path} to={path} onClick={() => setOpen(false)}>{label}</Link>)}
        <button className="mobile-theme" onClick={setDarkMode}>{darkMode ? <Sun size={16} /> : <Moon size={16} />} {darkMode ? 'Light appearance' : 'Dark appearance'}</button>
      </nav>
      <div className={`nav-actions ${open ? 'nav-actions-open' : ''}`}>
        <button className="icon-button theme-toggle" aria-label="Toggle dark mode" onClick={setDarkMode}>{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button>
        <Link to="/create-trip" className="button button-primary nav-plan">Plan a trip <ArrowRight size={16} /></Link>
        <Link to={user ? '/profile' : '/login'} className="avatar-link" aria-label="Your profile">{user?.name ? user.name.slice(0, 1).toUpperCase() : 'G'}</Link>
      </div>
    </div>
  </header>
}

function Footer() {
  return <footer className="footer">
    <div className="footer-main">
      <Link to="/" className="brand"><span className="brand-mark"><Compass size={20} /></span><span>travelmate<span className="brand-period">.</span></span></Link>
      <p>Thoughtful trips start here.<br />Explore more. Plan better. Travel smarter.</p>
      <div className="footer-links"><Link to="/explore">Explore</Link><Link to="/trips">My trips</Link><Link to="/wishlist">Wishlist</Link><Link to="/profile">Your profile</Link></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} TravelMate</span><span>Made for the places that stay with you.</span></div>
  </footer>
}

function Shell({ children, narrow = false }) {
  const { darkMode } = usePlanner()
  return <div className={`app-shell ${darkMode ? 'dark' : ''}`}><Navbar /><main className={narrow ? 'page-container narrow-container' : 'page-container'}>{children}</main><Footer /><Toast /></div>
}

function Eyebrow({ children }) { return <div className="eyebrow"><span />{children}</div> }

function DestinationCard({ destination, index = 0 }) {
  const { wishlist, toggleWishlist } = usePlanner()
  const saved = wishlist.includes(destination.id)
  return <motion.article className="destination-card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.035 }}>
    <Link to={`/destination/${destination.id}`} className="destination-image">
      <img src={destination.image} alt={`${destination.name}, ${destination.country}`} loading="lazy" />
      <span className="image-tag">{destination.category}</span>
    </Link>
    <button className={`heart-button ${saved ? 'is-saved' : ''}`} aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'} onClick={() => toggleWishlist(destination.id)}><Heart size={18} fill={saved ? 'currentColor' : 'none'} /></button>
    <Link to={`/destination/${destination.id}`} className="destination-card-copy">
      <div className="destination-title"><h3>{destination.name}</h3><span className="rating">★ {destination.rating}</span></div>
      <p><MapPin size={14} /> {destination.country}</p>
      <div className="destination-price"><span>From <b>{money(destination.price)}</b> <small>/ day</small></span><ArrowRight size={17} /></div>
    </Link>
  </motion.article>
}

function TripCard({ trip }) {
  const { destinations, deleteTrip, notify } = usePlanner()
  const destination = destinations.find((item) => item.id === trip.destinationId)
  const handleDelete = () => {
    if (window.confirm(`Delete “${trip.name}”? This cannot be undone.`)) {
      deleteTrip(trip.id)
      notify('Trip deleted.')
    }
  }
  return <article className="trip-card">
    <Link to={`/trips/${trip.id}/itinerary`} className="trip-cover">
      <img src={destination?.image || destinations[0].image} alt="" />
      <span className={`status-pill status-${trip.status || 'upcoming'}`}>{trip.status || 'Upcoming'}</span>
    </Link>
    <div className="trip-card-body">
      <div className="trip-card-title"><div><h3>{trip.name}</h3><p><MapPin size={14} /> {destination?.name || 'Destination not set'}, {destination?.country}</p></div><button className="icon-button subtle" onClick={handleDelete} aria-label={`Delete ${trip.name}`}><Trash2 size={16} /></button></div>
      <div className="trip-meta"><span><CalendarDays size={15} />{formatDate(trip.startDate)}{trip.endDate ? ` – ${formatDate(trip.endDate)}` : ''}</span><span><Wallet size={15} />{money(trip.budget)} budget</span></div>
      <div className="trip-card-actions">
        <Link to={`/trips/${trip.id}/itinerary`} className="button button-primary button-small">Open planner <ArrowRight size={15} /></Link>
        <Link to={`/create-trip?edit=${trip.id}`} className="button button-quiet button-small">Edit trip</Link>
      </div>
    </div>
  </article>
}

function HomePage() {
  const { destinations, trips, wishlist, notify } = usePlanner()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const firstTrip = trips[0]
  return <Shell>
    <section className="hero">
      <div className="hero-copy">
        <Eyebrow>Your next chapter is out there</Eyebrow>
        <h1>Go where you<br /><em>feel most alive.</em></h1>
        <p>From first idea to final boarding call, make every part of your journey feel a little more like you.</p>
        <form className="hero-search" onSubmit={(event) => { event.preventDefault(); navigate(`/explore${query ? `?q=${encodeURIComponent(query)}` : ''}`) }}>
          <Search size={19} /><input aria-label="Search destinations" placeholder="Where do you dream of going?" value={query} onChange={(event) => setQuery(event.target.value)} />
          <button className="button button-primary" type="submit">Find a place <ArrowRight size={16} /></button>
        </form>
        <div className="hero-note"><span className="avatar-stack"><i>J</i><i>A</i><i>M</i></span><span><b>12k+ curious travellers</b><br />planned their next escape here</span></div>
      </div>
      <div className="hero-visual">
        <img src="https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=1400&q=88" alt="Tropical coastline and mountains" />
        <div className="hero-photo-caption"><span className="caption-pin"><MapPin size={16} /></span><span><b>Somewhere in Bali</b><small>Make room for wonder</small></span></div>
        <div className="floating-weather"><Sun size={19} /><span><b>28°</b><small>Perfect escape weather</small></span></div>
        <span className="hero-scribble">the world is waiting</span>
      </div>
    </section>

    <section className="section-block popular-section">
      <div className="section-heading"><div><Eyebrow>Handpicked for you</Eyebrow><h2>Places worth the <em>long way around.</em></h2></div><Link to="/explore" className="text-link">Explore all places <ArrowRight size={17} /></Link></div>
      <div className="destination-grid">{destinations.slice(0, 4).map((destination, i) => <DestinationCard key={destination.id} destination={destination} index={i} />)}</div>
    </section>

    <section className="section-block package-section"><div className="section-heading"><div><Eyebrow>Thoughtfully put together</Eyebrow><h2>A few ways to <em>get going.</em></h2></div></div><div className="package-grid">
      {[{ name: 'The slow Bali week', place: destinations[0], days: '7 days · island reset', price: 720, tone: 'package-green' }, { name: 'Kyoto, at your pace', place: destinations[1], days: '5 days · culture & calm', price: 625, tone: 'package-yellow' }, { name: 'A little Alpine air', place: destinations[2], days: '6 days · mountain escape', price: 1260, tone: 'package-coral' }].map((item) => <article className={`package-card ${item.tone}`} key={item.name}><img src={item.place.image} alt="" /><div className="package-card-content"><span>{item.days}</span><h3>{item.name}</h3><div className="package-card-bottom"><p>Est. from <b>{money(item.price)}</b> <small>/ person</small></p><Link to={`/create-trip?destination=${item.place.id}`} aria-label={`Plan ${item.name}`}><ArrowRight size={17} /></Link></div></div></article>)}
    </div><p className="package-disclaimer">Indicative planning estimates only. Your actual trip costs will vary.</p></section>

    <section className="home-feature">
      <div className="feature-photo"><img src="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1400&q=85" alt="Mountain lake at sunset" /><div className="photo-stamp">A little<br />more <b>outside</b></div></div>
      <div className="feature-copy"><Eyebrow>More than a booking list</Eyebrow><h2>Your trip, your way.<br /><em>All in one place.</em></h2><p>Keep the big picture and the little details together. Build a day-by-day plan, keep your budget in check, and save the moments you want to remember.</p>
        <div className="feature-points"><span><Check size={17} /> Flexible day-by-day itineraries</span><span><Check size={17} /> Budgets that make sense</span><span><Check size={17} /> Your own travel journal</span></div>
        <Link to="/create-trip" className="button button-primary">Start planning <ArrowRight size={16} /></Link>
      </div>
    </section>

    <section className="section-block inspiration-section">
      <div className="section-heading"><div><Eyebrow>Little ideas, big adventures</Eyebrow><h2>Where will you <em>go next?</em></h2></div></div>
      <div className="inspiration-grid">
        {[destinations[1], destinations[5], destinations[8]].map((destination, index) => <Link to={`/destination/${destination.id}`} className={`inspiration-tile inspiration-${index + 1}`} key={destination.id} style={{ backgroundImage: `linear-gradient(0deg,rgba(18,30,22,.58),transparent 70%),url("${destination.image}")` }}><span>{destination.category} escape</span><b>{destination.name}</b></Link>)}
      </div>
    </section>

    <section className="section-block testimonials-section"><div className="section-heading"><div><Eyebrow>Good things, from good trips</Eyebrow><h2>A little love from <em>the road.</em></h2></div></div><div className="testimonial-grid">{[
      ['“It made the planning feel like part of the holiday. We actually remembered to leave space for doing nothing.”', 'Maya R.', 'Bali, Indonesia'],
      ['“Finally, one place for the budget, the dinner spots, and the tiny details I’d otherwise forget.”', 'Theo & Sam', 'Kyoto, Japan'],
      ['“Simple enough to use on the train, thoughtful enough to make our trip feel completely ours.”', 'Aisha K.', 'Swiss Alps'],
    ].map(([quote, name, place]) => <article className="testimonial-card" key={name}><span className="quote-mark">“</span><p>{quote}</p><div className="testimonial-author"><span>{name[0]}</span><div><b>{name}</b><small>{place}</small></div><span className="testimonial-stars">★★★★★</span></div></article>)}</div></section>

    <section className="home-cta"><div className="cta-sun">✳</div><Eyebrow>Your next great story starts here</Eyebrow><h2>Make a little room<br /><em>for somewhere new.</em></h2><Link to="/create-trip" className="button button-dark">Create your first trip <ArrowRight size={16} /></Link><p>Free to plan. Yours to remember.</p></section>
    <section className="newsletter-section"><div><Eyebrow>Postcards, not noise</Eyebrow><h2>A little inspiration<br /><em>for your inbox.</em></h2><p>Occasional ideas for the places and moments worth making time for.</p></div><form className="newsletter-form" onSubmit={(event) => { event.preventDefault(); const email = new FormData(event.currentTarget).get('email'); try { const saved = JSON.parse(localStorage.getItem('travelmate:newsletter') || '[]'); if (!saved.includes(email)) localStorage.setItem('travelmate:newsletter', JSON.stringify([...saved, email])); notify('You’re on the list. Look out for a little inspiration!'); event.currentTarget.reset() } catch { notify('We could not save your subscription on this device.', 'error') } }}><input type="email" name="email" placeholder="Your email address" aria-label="Your email address" required /><button className="button button-primary">Count me in <ArrowRight size={15} /></button><small>No spam. Just thoughtful travel notes, now and then.</small></form></section>
  </Shell>
}

function DashboardPage() {
  const { trips, destinations, wishlist, journal, user } = usePlanner()
  const upcoming = trips.find((trip) => trip.status !== 'past') || trips[0]
  const place = destinations.find((item) => item.id === upcoming?.destinationId)
  const countries = new Set(trips.map((trip) => destinations.find((item) => item.id === trip.destinationId)?.country).filter(Boolean)).size
  return <Shell>
    <div className="dashboard-welcome"><div><Eyebrow>Your travel desk</Eyebrow><h1>Good morning, {user?.name?.split(' ')[0] || 'traveller'} <span className="wave">✦</span></h1><p>Your next great story is just around the corner.</p></div><Link to="/create-trip" className="button button-primary"><Plus size={17} /> Plan a new trip</Link></div>
    <div className="stats-row"><StatCard icon={<Compass />} value={trips.length} label="Trips planned" detail="Every journey starts somewhere" /><StatCard icon={<Globe2 />} value={countries} label="Countries explored" detail="More stamps to collect" /><StatCard icon={<Heart />} value={wishlist.length} label="Saved places" detail="For your someday list" /><StatCard icon={<Sparkles />} value={journal.length} label="Memories saved" detail="The good stuff, kept close" /></div>
    <section className="dashboard-feature"><div className="section-heading"><div><Eyebrow>On the horizon</Eyebrow><h2>Your next <em>adventure.</em></h2></div><Link to="/trips" className="text-link">All trips <ArrowRight size={16} /></Link></div>
      {upcoming ? <div className="upcoming-card"><img src={place?.image || destinations[0].image} alt={place?.name} /><div className="upcoming-overlay"></div><div className="upcoming-copy"><span className="upcoming-kicker"><CalendarDays size={15} /> COMING UP</span><h3>{upcoming.name}</h3><p><MapPin size={15} /> {place?.name || 'Your destination'} · {formatDate(upcoming.startDate)}</p><div className="upcoming-actions"><Link to={`/trips/${upcoming.id}/itinerary`} className="button button-light">Continue planning <ArrowRight size={16} /></Link><Link to={`/trips/${upcoming.id}/budget`} className="upcoming-budget">Budget {money(upcoming.budget)}</Link></div></div></div> : <EmptyState icon={<Compass />} title="Your next adventure starts here" text="Create a trip and bring all the little details together." action="Plan a trip" to="/create-trip" />}
    </section>
    <div className="dashboard-lower"><section><div className="section-heading"><div><Eyebrow>Keep the momentum</Eyebrow><h2>Quick <em>actions.</em></h2></div></div><div className="quick-actions">
      <QuickAction to="/explore" icon={<Search />} title="Find inspiration" text="Browse places that feel like you" />
      <QuickAction to="/wishlist" icon={<Heart />} title="Your someday list" text={`${wishlist.length} places saved for later`} />
      <QuickAction to="/journal" icon={<Sparkles />} title="Save a memory" text="Keep the moments close" />
      <QuickAction to="/profile" icon={<Download />} title="Your travel data" text="Export or import a backup" />
    </div></section><section className="dash-note-card"><div className="note-icon"><Sun /></div><Eyebrow>A note for today</Eyebrow><h3>Leave a little space for the unexpected.</h3><p>The best travel memories rarely make it onto the itinerary. Give yourself room to wander.</p><Link to="/explore" className="text-link">Find your next place <ArrowRight size={16} /></Link></section></div>
  </Shell>
}

function StatCard({ icon, value, label, detail }) {
  return <div className="stat-card"><span className="stat-icon">{icon}</span><strong>{value}</strong><b>{label}</b><small>{detail}</small></div>
}
function QuickAction({ to, icon, title, text }) {
  return <Link to={to} className="quick-action"><span>{icon}</span><div><b>{title}</b><small>{text}</small></div><ArrowRight size={17} /></Link>
}
function EmptyState({ icon, title, text, action, to }) {
  return <div className="empty-state"><span className="empty-icon">{icon}</span><h3>{title}</h3><p>{text}</p>{action && <Link to={to} className="button button-primary">{action} <ArrowRight size={15} /></Link>}</div>
}

function ExplorePage() {
  const { destinations } = usePlanner()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') || '')
  const [category, setCategory] = useState('All places')
  const [country, setCountry] = useState('All countries')
  const [maxPrice, setMaxPrice] = useState(250)
  const [sort, setSort] = useState('popular')
  const countries = [...new Set(destinations.map((destination) => destination.country))]
  const filtered = useMemo(() => destinations.filter((destination) => {
    const matchesText = `${destination.name} ${destination.country} ${destination.category}`.toLowerCase().includes(query.toLowerCase())
    return matchesText && (category === 'All places' || destination.category === category) && (country === 'All countries' || destination.country === country) && destination.price <= maxPrice
  }).sort((a, b) => sort === 'price' ? a.price - b.price : b.rating - a.rating), [destinations, query, category, country, maxPrice, sort])
  return <Shell>
    <section className="page-intro explore-intro"><Eyebrow>Find your kind of somewhere</Eyebrow><h1>The world, a little <em>closer.</em></h1><p>Places worth getting lost in — picked for curious minds and open calendars.</p>
      <div className="explore-search"><Search size={19} /><input placeholder="Search a place, country, or feeling..." value={query} onChange={(event) => { setQuery(event.target.value); setParams(event.target.value ? { q: event.target.value } : {}) }} /><button onClick={() => { setQuery(''); setParams({}) }} aria-label="Clear search"><X size={17} /></button></div>
    </section>
    <div className="explore-layout"><aside className="filter-panel"><div className="filter-title"><h3>Find your fit</h3><ArrowDownUp size={17} /></div><label className="field-label">The feeling</label><div className="filter-chips">{categories.map((item) => <button key={item} className={`filter-chip ${category === item ? 'selected' : ''}`} onClick={() => setCategory(item)}>{item}</button>)}</div>
      <label className="field-label" htmlFor="country-filter">Country</label><select id="country-filter" className="input" value={country} onChange={(event) => setCountry(event.target.value)}><option>All countries</option>{countries.map((item) => <option key={item}>{item}</option>)}</select>
      <label className="field-label" htmlFor="budget-range">Daily budget <span className="filter-price">Up to {money(maxPrice)}</span></label><input id="budget-range" type="range" min="40" max="250" step="5" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} />
      <label className="field-label" htmlFor="sort-select">Sort by</label><select id="sort-select" className="input" value={sort} onChange={(event) => setSort(event.target.value)}><option value="popular">Most loved</option><option value="price">Lowest daily estimate</option></select>
    </aside>
    <section className="results-panel"><div className="results-heading"><p><b>{filtered.length} places</b> to get you dreaming</p><span>Prices are estimated per person / day</span></div>{filtered.length ? <div className="destination-grid results-grid">{filtered.map((destination, i) => <DestinationCard key={destination.id} destination={destination} index={i} />)}</div> : <EmptyState icon={<Search />} title="No places found just yet" text="Try widening your filters or searching for another destination." action={null} />}</section></div>
  </Shell>
}

function DestinationPage() {
  const { id } = useParams()
  const { destinations, trips, toggleWishlist, wishlist, notify, updateTrip } = usePlanner()
  const navigate = useNavigate()
  const destination = destinations.find((item) => item.id === id)
  if (!destination) return <Shell><EmptyState icon={<MapPin />} title="We couldn't find that place" text="Explore the map and find somewhere new to dream about." action="Explore places" to="/explore" /></Shell>
  return <Shell>
    <Link to="/explore" className="back-link"><ArrowLeft size={16} /> Back to explore</Link>
    <div className="detail-hero"><img src={destination.image} alt={`${destination.name} landscape`} /><div className="detail-hero-shade"></div><div className="detail-hero-copy"><span>{destination.category} · {destination.country}</span><h1>{destination.name}</h1><p><MapPin size={16} /> {destination.country} <span>·</span> <b>★ {destination.rating}</b></p></div><button className={`detail-save ${wishlist.includes(id) ? 'is-saved' : ''}`} onClick={() => toggleWishlist(id)}><Heart size={18} fill={wishlist.includes(id) ? 'currentColor' : 'none'} /> {wishlist.includes(id) ? 'Saved' : 'Save place'}</button></div>
    <div className="detail-layout"><div className="detail-main"><div className="detail-overview"><Eyebrow>A place to remember</Eyebrow><h2>A little about <em>{destination.name}.</em></h2><p>{destination.description}</p></div>
      <div className="detail-facts"><div><span>Best time to visit</span><b>{destination.days}</b></div><div><span>Estimated daily budget</span><b>{money(destination.price)} <small>/ person</small></b></div><div><span>Feels like</span><b>{destination.category} days</b></div></div>
      <section className="detail-section"><div className="section-heading"><div><Eyebrow>Don't miss</Eyebrow><h2>Worth the <em>detour.</em></h2></div></div><div className="place-list">{destination.attractions.map((item, index) => <div className="place-row" key={item}><span className="place-number">0{index + 1}</span><div><b>{item}</b><small>A local favourite · Add it to your day</small></div><MapPin size={17} /></div>)}</div></section>
      <section className="detail-section food-section"><div className="section-heading"><div><Eyebrow>Come hungry</Eyebrow><h2>A taste of <em>the place.</em></h2></div></div><div className="food-tags">{destination.foods.map((food) => <span key={food}>{food}</span>)}</div></section>
    </div><aside className="detail-aside"><div className="weather-card"><div className="weather-sun"><Sun size={23} /></div><span>THE WEATHER, ROUGHLY</span><strong>24°</strong><b>Warm and inviting</b><small>Sample forecast · Check again closer to your trip</small></div>
      <div className="aside-tip"><ShieldCheck size={20} /><div><b>Travel thoughtfully</b><p>Respect local customs, carry water, and leave every place as lovely as you found it.</p></div></div>
      <div className="add-trip-box"><h3>Want to make it real?</h3><p>Bring {destination.name} into a trip you’re planning.</p>{trips.length ? <select className="input" id="trip-select" defaultValue=""><option value="" disabled>Choose a trip</option>{trips.map((trip) => <option value={trip.id} key={trip.id}>{trip.name}</option>)}</select> : null}
      <button className="button button-primary full-button" onClick={() => { const selected = document.getElementById('trip-select')?.value; if (selected) { const trip = trips.find((item) => item.id === selected); const days = trip?.itinerary || []; const targetDay = days[0] || { id: `day-${Date.now()}`, date: trip?.startDate || new Date().toISOString().slice(0, 10), activities: [] }; const activity = { id: `activity-${Date.now()}`, time: '10:00', title: `Explore ${destination.name}`, place: destination.attractions[0], category: 'Sightseeing', cost: 0, notes: `Suggested stop · Estimated daily destination budget: ${money(destination.price)}.` }; updateTrip(selected, { itinerary: days.length ? [{ ...targetDay, activities: [...(targetDay.activities || []), activity] }, ...days.slice(1)] : [{ ...targetDay, activities: [activity] }] }); notify(`${destination.name} added to your itinerary.`); navigate(`/trips/${selected}/itinerary`) } else navigate(`/create-trip?destination=${destination.id}`) }}>{trips.length ? 'Add to trip' : 'Create a trip'} <ArrowRight size={16} /></button></div>
    </aside></div>
  </Shell>
}

function TripsPage() {
  const { trips } = usePlanner()
  const [tab, setTab] = useState('All trips')
  const shown = trips.filter((trip) => tab === 'All trips' || (tab === 'Drafts' ? trip.status === 'draft' : tab === 'Past trips' ? trip.status === 'past' : trip.status !== 'past' && trip.status !== 'draft'))
  return <Shell>
    <div className="page-title-row"><div><Eyebrow>Your journeys, all together</Eyebrow><h1>My <em>trips.</em></h1><p>Big plans, little details, and everything in between.</p></div><Link to="/create-trip" className="button button-primary"><Plus size={17} /> Create a trip</Link></div>
    <div className="tabs">{['All trips', 'Upcoming', 'Past trips', 'Drafts'].map((item) => <button key={item} onClick={() => setTab(item)} className={tab === item ? 'active-tab' : ''}>{item}</button>)}</div>
    {shown.length ? <div className="trip-grid">{shown.map((trip) => <TripCard key={trip.id} trip={trip} />)}</div> : <EmptyState icon={<Backpack />} title={`No ${tab.toLowerCase()} yet`} text="Your next trip is waiting to be imagined. Start with a place that calls to you." action="Create a trip" to="/create-trip" />}
  </Shell>
}

function CreateTripPage() {
  const { destinations, trips, addTrip, updateTrip, notify } = usePlanner()
  const [search] = useSearchParams()
  const editId = search.get('edit')
  const trip = trips.find((item) => item.id === editId)
  const destinationParam = search.get('destination')
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: trip || { destinationId: destinationParam || '', travelers: 1, style: 'Slow travel', accommodation: 'Boutique stay', transport: 'Public transport', budget: 1200 },
  })
  const navigate = useNavigate()
  const submit = (values) => {
    if (values.endDate < values.startDate) return notify('Return date must be after your departure.', 'error')
    if (trip) {
      updateTrip(trip.id, values)
      notify('Your trip details have been updated.')
      navigate('/trips')
    } else {
      const created = addTrip(values)
      notify('Your new trip is ready to shape.')
      navigate(`/trips/${created.id}/itinerary`)
    }
  }
  return <Shell narrow>
    <div className="wizard-heading"><Link to="/trips" className="back-link"><ArrowLeft size={16} /> Your trips</Link><Eyebrow>{trip ? 'Keep shaping the details' : 'Good plans start with a daydream'}</Eyebrow><h1>{trip ? 'Edit your' : 'Let’s plan'} <em>{trip ? 'trip.' : 'next trip.'}</em></h1><p>A few details now. The fun bits come next.</p><div className="wizard-progress"><span className="progress-current"></span><span></span><span></span><small>TRIP BASICS</small></div></div>
    <form className="form-card trip-form" onSubmit={handleSubmit(submit)}>
      <div className="form-section-title"><span>01</span><div><h2>The big picture</h2><p>Where, when, and who’s coming along.</p></div></div>
      <div className="form-grid"><Field label="Give this trip a name" error={errors.name?.message}><input className="input" placeholder="A little Bali escape" {...register('name', { required: 'Give your trip a name.' })} /></Field>
        <Field label="Where are you headed?" error={errors.destinationId?.message}><select className="input" {...register('destinationId', { required: 'Choose a destination.' })}><option value="">Choose a destination</option>{destinations.map((item) => <option key={item.id} value={item.id}>{item.name}, {item.country}</option>)}</select></Field>
        <Field label="Departure" error={errors.startDate?.message}><input className="input" type="date" {...register('startDate', { required: 'Choose a departure date.' })} /></Field>
        <Field label="Return" error={errors.endDate?.message}><input className="input" type="date" {...register('endDate', { required: 'Choose a return date.' })} /></Field>
        <Field label="Travellers"><input className="input" type="number" min="1" max="30" {...register('travelers', { valueAsNumber: true, min: 1, max: 30 })} /></Field>
        <Field label="Your travel style"><select className="input" {...register('style')}><option>Slow travel</option><option>Culture & history</option><option>Outdoor adventure</option><option>Food & discovery</option><option>A little bit of everything</option></select></Field>
      </div>
      <div className="form-section-title form-section-spaced"><span>02</span><div><h2>Make it yours</h2><p>A budget and the little comforts you care about.</p></div></div>
      <div className="form-grid"><Field label="Estimated total budget (USD)"><div className="input-prefix"><span>$</span><input className="input" type="number" min="0" {...register('budget', { valueAsNumber: true, min: 0 })} /></div></Field>
        <Field label="Where you’ll stay"><select className="input" {...register('accommodation')}><option>Boutique stay</option><option>Hotel</option><option>Guesthouse</option><option>Apartment rental</option><option>Camping / outdoors</option><option>Still deciding</option></select></Field>
        <Field label="Getting around"><select className="input" {...register('transport')}><option>Public transport</option><option>Rental car</option><option>Walking & cycling</option><option>Scooter</option><option>Private transfers</option><option>Still deciding</option></select></Field>
        <Field label="A note to future you" className="field-wide"><textarea className="input textarea" placeholder="What are you most looking forward to?" {...register('description')} /></Field>
      </div>
      <div className="form-footer"><p><ShieldCheck size={16} /> Your plans are saved privately on this device.</p><button className="button button-primary" type="submit">{trip ? 'Save changes' : 'Build my itinerary'} <ArrowRight size={16} /></button></div>
    </form>
  </Shell>
}
function Field({ label, error, children, className = '' }) {
  return <label className={`field ${className}`}><span className="field-label">{label}</span>{children}{error && <small className="field-error">{error}</small>}</label>
}

function TripSubnav({ trip, destination }) {
  const { id } = useParams()
  const links = [['itinerary', 'Itinerary'], ['budget', 'Budget'], ['map', 'Map'], ['checklist', 'Checklist']]
  return <div className="planner-heading"><Link to="/trips" className="back-link"><ArrowLeft size={15} /> All trips</Link><div className="planner-title"><div><Eyebrow>{destination?.name || 'Your trip'} · {formatDate(trip.startDate)}</Eyebrow><h1>{trip.name}</h1></div><Link to={`/create-trip?edit=${trip.id}`} className="button button-quiet button-small">Edit trip</Link></div><nav className="planner-tabs">{links.map(([path, label]) => <Link key={path} className={window.location.pathname.endsWith(path) ? 'planner-tab-active' : ''} to={`/trips/${id}/${path}`}>{label}</Link>)}</nav></div>
}

function getTripData(id, trips) { return trips.find((item) => item.id === id) }
function TripPlannerLayout({ children }) {
  const { id } = useParams()
  const { trips, destinations } = usePlanner()
  const trip = getTripData(id, trips)
  if (!trip) return <Navigate to="/trips" replace />
  const destination = destinations.find((item) => item.id === trip.destinationId)
  return <Shell><TripSubnav trip={trip} destination={destination} />{children}</Shell>
}

function ItineraryPage() {
  const { id } = useParams()
  const { trips, updateTrip, notify, destinations } = usePlanner()
  const trip = getTripData(id, trips) || { id, destinationId: '', startDate: '', itinerary: [], expenses: [], checklist: [], budget: 0 }
  const [dayIndex, setDayIndex] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [activity, setActivity] = useState({ time: '10:00', title: '', place: '', category: 'Sightseeing', cost: 0, notes: '' })
  const [editingActivityId, setEditingActivityId] = useState(null)
  const [dragged, setDragged] = useState(null)
  const destination = destinations.find((item) => item.id === trip.destinationId)
  const itinerary = trip.itinerary || []
  const days = itinerary.length ? itinerary : [{ id: 'day-1', date: trip.startDate || new Date().toISOString().slice(0, 10), activities: [] }]
  const activeDay = days[Math.min(dayIndex, days.length - 1)]
  const save = (nextDays) => updateTrip(trip.id, { itinerary: nextDays })
  const addDay = () => {
    const nextDate = new Date(`${days[days.length - 1].date}T12:00:00`)
    nextDate.setDate(nextDate.getDate() + 1)
    save([...days, { id: `day-${Date.now()}`, date: nextDate.toISOString().slice(0, 10), activities: [] }])
    setDayIndex(days.length)
    notify('A new day has been added.')
  }
  const addActivity = (event) => {
    event.preventDefault()
    if (!activity.title.trim()) return
    const updatedActivity = { ...activity, id: editingActivityId || `activity-${Date.now()}`, cost: Number(activity.cost) || 0 }
    const next = days.map((day, index) => index === dayIndex ? {
      ...day,
      activities: editingActivityId
        ? day.activities.map((item) => item.id === editingActivityId ? updatedActivity : item)
        : [...day.activities, updatedActivity],
    } : day)
    save(next)
    setActivity({ time: '10:00', title: '', place: '', category: 'Sightseeing', cost: 0, notes: '' })
    setEditingActivityId(null)
    setFormOpen(false)
    notify(editingActivityId ? 'Activity updated.' : 'Activity added to your day.')
  }
  const removeActivity = (activityId) => save(days.map((day, index) => index === dayIndex ? { ...day, activities: day.activities.filter((item) => item.id !== activityId) } : day))
  const duplicateActivity = (item) => save(days.map((day, index) => index === dayIndex ? { ...day, activities: [...day.activities, { ...item, id: `activity-${Date.now()}`, title: `${item.title} (copy)` }] } : day))
  const reorder = (targetId) => {
    if (!dragged || dragged === targetId) return
    const items = [...activeDay.activities]
    const from = items.findIndex((item) => item.id === dragged)
    const to = items.findIndex((item) => item.id === targetId)
    const [item] = items.splice(from, 1)
    items.splice(to, 0, item)
    save(days.map((day, index) => index === dayIndex ? { ...day, activities: items } : day))
    setDragged(null)
  }
  return <TripPlannerLayout>
    <div className="itinerary-topline"><div><h2>Make a day of it.</h2><p>Start with a loose plan. Leave room for the lovely surprises.</p></div><div className="itinerary-actions"><button className="button button-quiet" onClick={() => window.print()}><Download size={16} /> Print / save PDF</button><button className="button button-primary" onClick={() => { setActivity({ time: '10:00', title: '', place: '', category: 'Sightseeing', cost: 0, notes: '' }); setEditingActivityId(null); setFormOpen(!formOpen) }}><Plus size={17} /> Add to this day</button></div></div>
    <div className="itinerary-layout"><aside className="day-list"><div className="day-list-title">YOUR DAYS <span>{days.length}</span></div>{days.map((day, index) => <button key={day.id} className={`day-select ${index === dayIndex ? 'selected-day' : ''}`} onClick={() => setDayIndex(index)}><span className="day-count">DAY {String(index + 1).padStart(2, '0')}</span><b>{formatDate(day.date)}</b><small>{day.activities.length} {day.activities.length === 1 ? 'moment' : 'moments'} planned</small></button>)}<button className="add-day-button" onClick={addDay}><Plus size={16} /> Add another day</button></aside>
      <section className="timeline-panel"><div className="timeline-heading"><div><span className="timeline-date">{formatDate(activeDay.date)}</span><h3>{destination?.name || 'Your destination'}, at your pace.</h3></div><span className="day-cost"><Wallet size={15} /> {money(activeDay.activities.reduce((sum, item) => sum + Number(item.cost || 0), 0))} est.</span></div>
        {formOpen && <form className="activity-form" onSubmit={addActivity}><div className="form-grid"><Field label="What are you doing?"><input className="input" required autoFocus value={activity.title} onChange={(event) => setActivity({ ...activity, title: event.target.value })} placeholder="A visit to the old town" /></Field><Field label="Time"><input className="input" type="time" value={activity.time} onChange={(event) => setActivity({ ...activity, time: event.target.value })} /></Field><Field label="Where"><input className="input" value={activity.place} onChange={(event) => setActivity({ ...activity, place: event.target.value })} placeholder="Place or neighbourhood" /></Field><Field label="Type of activity"><select className="input" value={activity.category} onChange={(event) => setActivity({ ...activity, category: event.target.value })}>{['Sightseeing', 'Restaurant', 'Food', 'Culture', 'Outdoors', 'Transport', 'Other'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Estimated cost (USD)"><input className="input" type="number" min="0" value={activity.cost} onChange={(event) => setActivity({ ...activity, cost: event.target.value })} /></Field><Field label="Notes" className="field-wide"><textarea className="input textarea activity-notes-input" value={activity.notes} onChange={(event) => setActivity({ ...activity, notes: event.target.value })} placeholder="Anything future-you should remember?" /></Field></div><div className="activity-form-actions"><button className="button button-primary button-small">{editingActivityId ? 'Save activity' : 'Add this moment'}</button><button type="button" className="button button-quiet button-small" onClick={() => { setFormOpen(false); setEditingActivityId(null) }}>Cancel</button></div></form>}
        {activeDay.activities.length ? <div className="timeline">{activeDay.activities.map((item) => <article key={item.id} draggable onDragStart={() => setDragged(item.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => reorder(item.id)} className="timeline-item"><span className="timeline-dot"></span><time>{item.time}</time><div className="activity-card"><div className="activity-card-head"><span className="activity-kind">{item.category}</span><div className="activity-controls"><button className="icon-button subtle" onClick={() => { setActivity({ time: item.time || '10:00', title: item.title, place: item.place || '', category: item.category || 'Sightseeing', cost: item.cost || 0, notes: item.notes || '' }); setEditingActivityId(item.id); setFormOpen(true) }} title="Edit activity" aria-label="Edit activity"><Pencil size={14} /></button><button className="icon-button subtle" onClick={() => duplicateActivity(item)} title="Duplicate activity" aria-label="Duplicate activity">⧉</button><button className="icon-button subtle" onClick={() => removeActivity(item.id)} aria-label="Remove activity"><Trash2 size={15} /></button></div></div><h4>{item.title}</h4>{item.place && <p className="activity-place"><MapPin size={14} />{item.place}</p>}{item.notes && <p className="activity-notes">{item.notes}</p>}<span className="activity-cost">{money(item.cost)}</span></div></article>)}</div> : <div className="timeline-empty"><span><Sparkles /></span><h3>This day is yours to shape.</h3><p>Add a place, a meal, or a moment you don’t want to miss.</p><button className="button button-quiet button-small" onClick={() => { setEditingActivityId(null); setFormOpen(true) }}><Plus size={15} /> Add your first activity</button></div>}
      </section>
    </div>
  </TripPlannerLayout>
}

function BudgetPage() {
  const { id } = useParams()
  const { trips, updateTrip, notify } = usePlanner()
  const trip = getTripData(id, trips) || { id, destinationId: '', startDate: '', itinerary: [], expenses: [], checklist: [], budget: 0 }
  const [expense, setExpense] = useState({ title: '', category: 'Food', amount: '', date: trip.startDate || '' })
  const planned = (trip.itinerary || []).flatMap((day) => day.activities || []).reduce((sum, item) => sum + Number(item.cost || 0), 0)
  const actual = (trip.expenses || []).reduce((sum, item) => sum + Number(item.amount || 0), 0)
  const categoriesData = ['Accommodation', 'Food', 'Transport', 'Activities', 'Shopping'].map((category) => ({
    name: category,
    value: trip.expenses.filter((item) => item.category === category).reduce((sum, item) => sum + Number(item.amount || 0), 0) +
      (category === 'Activities' ? planned : 0),
  })).filter((item) => item.value > 0)
  const addExpense = (event) => {
    event.preventDefault()
    if (!expense.title.trim() || Number(expense.amount) <= 0) return notify('Add an expense name and amount greater than zero.', 'error')
    updateTrip(trip.id, { expenses: [{ ...expense, amount: Number(expense.amount), id: `expense-${Date.now()}` }, ...(trip.expenses || [])] })
    setExpense({ title: '', category: 'Food', amount: '', date: trip.startDate || '' })
    notify('Expense added to your trip.')
  }
  const removeExpense = (expenseId) => updateTrip(trip.id, { expenses: trip.expenses.filter((item) => item.id !== expenseId) })
  return <TripPlannerLayout>
    <div className="budget-topline"><div><h2>Spend on the good stuff.</h2><p>A clear view of your plan, with room for a little spontaneity.</p></div><span className="estimate-label">Estimated amounts · sample exchange rates, not live prices</span></div>
    <div className="budget-summary"><div className="budget-total"><span>YOUR TRIP BUDGET</span><strong>{money(trip.budget)}</strong><small>Planned for your whole trip</small></div><div className="budget-metric"><span>Estimated activities</span><b>{money(planned)}</b><small>From your itinerary</small></div><div className="budget-metric"><span>Actual expenses</span><b>{money(actual)}</b><small>Logged so far</small></div><div className={`budget-metric ${actual > Number(trip.budget) ? 'over-budget' : ''}`}><span>Left to enjoy</span><b>{money(Number(trip.budget) - actual - planned)}</b><small>Budget − logged − planned</small></div></div>
    <div className="budget-columns"><section className="budget-panel"><div className="panel-heading"><div><Eyebrow>What it looks like so far</Eyebrow><h3>Spend by <em>category.</em></h3></div></div>{categoriesData.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height={250}><PieChart><Pie data={categoriesData} dataKey="value" nameKey="name" innerRadius={66} outerRadius={95} paddingAngle={4}>{categoriesData.map((item, index) => <Cell key={item.name} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip formatter={(value) => money(value)} /></PieChart></ResponsiveContainer><div className="chart-legend">{categoriesData.map((item, index) => <span key={item.name}><i style={{ background: chartColors[index % chartColors.length] }} />{item.name}<b>{money(item.value)}</b></span>)}</div></div> : <div className="chart-empty"><Wallet size={22} /><p>Your expense picture will come together here.</p><small>Add an expense or itinerary activity to get started.</small></div>}</section>
      <section className="budget-panel expense-panel"><div className="panel-heading"><div><Eyebrow>Keep the little things in view</Eyebrow><h3>Log an <em>expense.</em></h3></div></div><form className="expense-form" onSubmit={addExpense}><Field label="What was it?"><input className="input" placeholder="A lovely lunch" value={expense.title} onChange={(event) => setExpense({ ...expense, title: event.target.value })} /></Field><div className="form-grid"><Field label="Category"><select className="input" value={expense.category} onChange={(event) => setExpense({ ...expense, category: event.target.value })}>{['Accommodation', 'Food', 'Transport', 'Activities', 'Shopping'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Amount (USD)"><input className="input" type="number" min="0" step="0.01" value={expense.amount} onChange={(event) => setExpense({ ...expense, amount: event.target.value })} /></Field></div><button className="button button-primary full-button"><Plus size={16} /> Add expense</button></form></section></div>
    <section className="expense-list-section"><div className="panel-heading"><div><Eyebrow>The real-life details</Eyebrow><h3>Recent <em>expenses.</em></h3></div></div>{trip.expenses?.length ? <div className="expense-table">{trip.expenses.map((item) => <div className="expense-row" key={item.id}><span className="expense-dot">{item.category.slice(0, 1)}</span><div><b>{item.title}</b><small>{item.category} · {formatDate(item.date)}</small></div><strong>{money(item.amount)}</strong><button className="icon-button subtle" onClick={() => removeExpense(item.id)} aria-label={`Remove ${item.title}`}><Trash2 size={15} /></button></div>)}</div> : <p className="muted-copy">No expenses logged yet. Add the first one above.</p>}</section>
  </TripPlannerLayout>
}

function MapPage() {
  const { id } = useParams()
  const { trips, destinations } = usePlanner()
  const trip = getTripData(id, trips) || { id, destinationId: '', startDate: '', itinerary: [], expenses: [], checklist: [], budget: 0 }
  const destination = destinations.find((item) => item.id === trip.destinationId) || destinations[0]
  const [selected, setSelected] = useState(destination.name)
  const places = [destination.name, ...(destination.attractions || [])]
  const points = [destination.coordinates, ...[0, 1, 2].map((n) => [destination.coordinates[0] + (n - 1) * 0.022, destination.coordinates[1] + (n - 1) * 0.034])]
  const pin = new L.Icon({ iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png', iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png', shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png', iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34] })
  return <TripPlannerLayout>
    <div className="budget-topline"><div><h2>Get a feel for the place.</h2><p>Your destination and the spots on your itinerary, all on the map.</p></div><span className="estimate-label"><MapPin size={14} /> OpenStreetMap · community powered</span></div>
    <div className="map-layout"><section className="map-frame"><MapContainer center={destination.coordinates} zoom={11} scrollWheelZoom={false} style={{ height: '100%', minHeight: 470, width: '100%' }}><TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />{places.map((place, index) => <Marker key={place} position={points[index]} icon={pin} eventHandlers={{ click: () => setSelected(place) }}><Popup>{place}</Popup></Marker>)}</MapContainer></section>
      <aside className="map-sidebar"><Eyebrow>Your places</Eyebrow><h3>{destination.name}, <em>on the map.</em></h3><p>Choose a pin to keep it in mind for your trip.</p><div className="map-place-list">{places.map((place, index) => <button className={`map-place ${selected === place ? 'map-place-selected' : ''}`} key={place} onClick={() => setSelected(place)}><span>{index === 0 ? <MapPin size={17} /> : String(index).padStart(2, '0')}</span><div><b>{place}</b><small>{index === 0 ? 'Your destination' : 'Suggested nearby stop'}</small></div><ArrowRight size={15} /></button>)}</div><div className="map-note"><ShieldCheck size={16} /> Map markers are illustrative; confirm exact locations before travelling.</div></aside></div>
  </TripPlannerLayout>
}

const starterChecklist = [
  { id: 'passport', text: 'Passport & travel documents', group: 'Documents' },
  { id: 'insurance', text: 'Travel insurance details', group: 'Documents' },
  { id: 'tickets', text: 'Tickets & reservation confirmations', group: 'Documents' },
  { id: 'wallet', text: 'Cards, cash & emergency contacts', group: 'Essentials' },
  { id: 'medication', text: 'Personal medication & first aid', group: 'Essentials' },
  { id: 'charger', text: 'Phone charger & travel adapter', group: 'Packing' },
  { id: 'shoes', text: 'Comfortable walking shoes', group: 'Packing' },
  { id: 'layers', text: 'Layers for changing weather', group: 'Packing' },
]
function ChecklistPage() {
  const { id } = useParams()
  const { trips, updateTrip, notify } = usePlanner()
  const trip = getTripData(id, trips) || { id, destinationId: '', startDate: '', itinerary: [], expenses: [], checklist: [], budget: 0 }
  const items = trip.checklist?.length ? trip.checklist : starterChecklist.map((item) => ({ ...item, done: false }))
  const [newItem, setNewItem] = useState('')
  const doneCount = items.filter((item) => item.done).length
  const toggle = (itemId) => updateTrip(trip.id, { checklist: items.map((item) => item.id === itemId ? { ...item, done: !item.done } : item) })
  const add = (event) => {
    event.preventDefault()
    if (!newItem.trim()) return
    updateTrip(trip.id, { checklist: [...items, { id: `custom-${Date.now()}`, text: newItem.trim(), group: 'My list', done: false }] })
    setNewItem('')
    notify('Added to your checklist.')
  }
  const groups = [...new Set(items.map((item) => item.group))]
  return <TripPlannerLayout>
    <div className="checklist-hero"><div><h2>Pack light. <em>Feel ready.</em></h2><p>The little checklist that means one less thing to think about.</p></div><div className="check-progress"><strong>{doneCount}<small>/{items.length}</small></strong><span>ready to go</span></div></div>
    <div className="check-progress-bar"><span style={{ width: `${items.length ? doneCount / items.length * 100 : 0}%` }} /></div>
    <form className="add-check-item" onSubmit={add}><Plus size={18} /><input aria-label="Add checklist item" placeholder="Add your own reminder..." value={newItem} onChange={(event) => setNewItem(event.target.value)} /><button className="button button-primary button-small">Add item</button></form>
    <div className="checklist-columns">{groups.map((group) => <section className="check-group" key={group}><div className="check-group-heading"><h3>{group}</h3><span>{items.filter((item) => item.group === group && item.done).length}/{items.filter((item) => item.group === group).length}</span></div>{items.filter((item) => item.group === group).map((item) => <label className={`check-item ${item.done ? 'checked-item' : ''}`} key={item.id}><input type="checkbox" checked={!!item.done} onChange={() => toggle(item.id)} /><span className="custom-checkbox"><Check size={13} /></span><span>{item.text}</span></label>)}</section>)}</div>
    {doneCount === items.length && items.length > 0 && <div className="checklist-done"><Sparkles size={18} /> Nicely done. You’re feeling ready.</div>}
  </TripPlannerLayout>
}

function WishlistPage() {
  const { wishlist, destinations } = usePlanner()
  const saved = destinations.filter((destination) => wishlist.includes(destination.id))
  return <Shell><div className="page-title-row"><div><Eyebrow>A someday list, made real</Eyebrow><h1>Places to <em>keep close.</em></h1><p>Little sparks of inspiration for whenever you’re ready.</p></div><Link to="/explore" className="button button-primary">Find more places <ArrowRight size={16} /></Link></div>
    {saved.length ? <div className="destination-grid wishlist-grid">{saved.map((destination, index) => <DestinationCard key={destination.id} destination={destination} index={index} />)}</div> : <EmptyState icon={<Heart />} title="Your list is still a blank page" text="Save a destination that catches your eye. Your future self will thank you." action="Explore places" to="/explore" />}
  </Shell>
}

function JournalPage() {
  const { journal, destinations, addJournalEntry, updateJournalEntry, deleteJournalEntry, notify } = usePlanner()
  const [editing, setEditing] = useState(null)
  const [entry, setEntry] = useState({ title: '', destinationId: '', date: '', note: '', image: '' })
  const reset = () => { setEntry({ title: '', destinationId: '', date: '', note: '', image: '' }); setEditing(null) }
  const submit = (event) => {
    event.preventDefault()
    if (!entry.title.trim() || !entry.note.trim()) return notify('Add a title and a note for this memory.', 'error')
    editing ? updateJournalEntry(editing, entry) : addJournalEntry(entry)
    notify(editing ? 'Memory updated.' : 'A new memory is tucked away.')
    reset()
  }
  const editEntry = (item) => { setEditing(item.id); setEntry({ title: item.title, destinationId: item.destinationId || '', date: item.date || '', note: item.note, image: item.image || '' }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const remove = (item) => { if (window.confirm(`Delete “${item.title}” from your journal?`)) { deleteJournalEntry(item.id); notify('Memory deleted.') } }
  return <Shell><div className="page-title-row"><div><Eyebrow>The moments between the plans</Eyebrow><h1>Your travel <em>journal.</em></h1><p>Keep the little things you never want to forget.</p></div><span className="journal-count"><Sparkles size={16} /> {journal.length} {journal.length === 1 ? 'memory' : 'memories'}</span></div>
    <section className="journal-compose"><div className="compose-heading"><span className="compose-icon"><Sparkles /></span><div><h2>{editing ? 'Edit this memory' : 'A moment worth keeping?'}</h2><p>Jot it down while it still feels like yesterday.</p></div></div><form onSubmit={submit}><div className="form-grid"><Field label="Give this memory a title"><input className="input" placeholder="The best little café in Kyoto" value={entry.title} onChange={(event) => setEntry({ ...entry, title: event.target.value })} /></Field><Field label="Where did it happen?"><select className="input" value={entry.destinationId} onChange={(event) => setEntry({ ...entry, destinationId: event.target.value })}><option value="">Choose a place (optional)</option>{destinations.map((item) => <option value={item.id} key={item.id}>{item.name}, {item.country}</option>)}</select></Field><Field label="When was it?"><input className="input" type="date" value={entry.date} onChange={(event) => setEntry({ ...entry, date: event.target.value })} /></Field><Field label="A photo link (optional)"><input className="input" type="url" placeholder="https://..." value={entry.image} onChange={(event) => setEntry({ ...entry, image: event.target.value })} /></Field><Field label="Tell the story" className="field-wide"><textarea className="input textarea" placeholder="The light, the smell of the street, what made you laugh..." value={entry.note} onChange={(event) => setEntry({ ...entry, note: event.target.value })} /></Field></div><div className="compose-actions">{editing && <button className="button button-quiet" type="button" onClick={reset}>Cancel edit</button>}<button className="button button-primary"><Plus size={16} /> {editing ? 'Save changes' : 'Save this memory'}</button></div></form></section>
    {journal.length ? <div className="journal-grid">{journal.map((item) => { const place = destinations.find((destination) => destination.id === item.destinationId); return <article className="journal-card" key={item.id}>{item.image ? <img className="journal-image" src={item.image} alt="" /> : <div className="journal-image journal-placeholder"><Sparkles /></div>}<div className="journal-card-body"><div className="journal-card-meta">{place && <span><MapPin size={13} />{place.name}</span>}{item.date && <span>{formatDate(item.date)}</span>}</div><h3>{item.title}</h3><p>{item.note}</p><div className="journal-card-actions"><button className="button button-quiet button-small" onClick={() => editEntry(item)}>Edit memory</button><button className="icon-button subtle" onClick={() => remove(item)} aria-label={`Delete ${item.title}`}><Trash2 size={15} /></button></div></div></article> })}</div> : <EmptyState icon={<Sparkles />} title="A journal ready for its first story" text="A perfect sunset, a happy accident, that one unforgettable meal — it all belongs here." />}
  </Shell>
}

function ProfilePage() {
  const { user, setUser, trips, destinations, notify, importData, wishlist, journal, darkMode } = usePlanner()
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [currency, setCurrency] = useState(user?.currency || 'USD')
  const countries = new Set(trips.map((trip) => destinations.find((item) => item.id === trip.destinationId)?.country).filter(Boolean)).size
  const save = (event) => { event.preventDefault(); setUser({ ...user, name, email, currency }); notify('Your profile has been saved.') }
  const exportData = () => {
    const content = localStorage.getItem('travelmate:v1') || '{}'
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }))
    link.download = 'travelmate-backup.json'
    link.click()
    URL.revokeObjectURL(link.href)
    notify('Your TravelMate backup is ready.')
  }
  const handleImport = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try { importData(JSON.parse(await file.text())); notify('Your backup has been imported.') }
    catch (error) { notify(error.message || 'This file could not be imported.', 'error') }
    event.target.value = ''
  }
  const signOut = () => { setUser(null); setName(''); setEmail(''); notify('You have been signed out.') }
  return <Shell narrow><div className="page-title-row"><div><Eyebrow>A little space that’s all yours</Eyebrow><h1>Your <em>profile.</em></h1><p>Set your preferences, keep your data close.</p></div><div className="profile-avatar">{name ? name[0].toUpperCase() : 'T'}</div></div>
    <div className="profile-stats"><StatCard icon={<Compass />} value={trips.length} label="Trips planned" detail="Every journey starts somewhere" /><StatCard icon={<Globe2 />} value={countries} label="Countries explored" detail="One place at a time" /><StatCard icon={<Heart />} value={wishlist.length} label="Saved places" detail="For your someday list" /><StatCard icon={<Sparkles />} value={journal.length} label="Memories saved" detail="Worth keeping close" /></div>
    <form className="form-card profile-form" onSubmit={save}><div className="form-section-title"><span>01</span><div><h2>About you</h2><p>Make your TravelMate feel a little more personal.</p></div></div><div className="form-grid"><Field label="Your name"><input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="What should we call you?" /></Field><Field label="Email address"><input className="input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></Field><Field label="Preferred currency"><select className="input" value={currency} onChange={(event) => setCurrency(event.target.value)}><option value="USD">US Dollar (USD)</option><option value="EUR">Euro (EUR)</option><option value="GBP">British Pound (GBP)</option><option value="INR">Indian Rupee (INR)</option><option value="JPY">Japanese Yen (JPY)</option></select><small className="currency-note">Converted using indicative sample rates, not live exchange data.</small></Field></div><div className="form-footer"><p>{darkMode ? <Moon size={16} /> : <Sun size={16} />} Your preferences are saved on this device.</p><button className="button button-primary">Save profile</button></div></form>
    <section className="data-tools"><div><Eyebrow>Your data belongs to you</Eyebrow><h2>Take it <em>with you.</em></h2><p>Export a backup of your trips, journal, and saved places — or restore a previous one.</p></div><div className="data-actions"><button className="button button-quiet" onClick={exportData}><Download size={16} /> Export my data</button><label className="button button-quiet import-button"><Plus size={16} /> Import backup<input type="file" accept="application/json,.json" onChange={handleImport} /></label></div></section>
    {user && <div className="signout-row"><div><b>Signed in on this device</b><small>Demo account · Authentication is stored locally for this MVP.</small></div><button className="button button-quiet" onClick={signOut}>Sign out</button></div>}
  </Shell>
}

function AuthPage({ mode }) {
  const { setUser, notify } = usePlanner()
  const navigate = useNavigate()
  const isRegister = mode === 'register'
  const { register, handleSubmit, formState: { errors } } = useForm()
  const onSubmit = (values) => {
    if (mode === 'forgot') { notify('If an account exists for that email, reset instructions are on their way.'); navigate('/login'); return }
    setUser({ name: values.name || values.email.split('@')[0], email: values.email })
    notify(isRegister ? 'Your TravelMate profile is ready.' : 'Welcome back to TravelMate.')
    navigate('/dashboard')
  }
  return <Shell narrow><div className="auth-wrap"><Link to="/" className="brand auth-brand"><span className="brand-mark"><Compass size={21} /></span><span>travelmate<span className="brand-period">.</span></span></Link><Eyebrow>{mode === 'forgot' ? 'A quick reset' : isRegister ? 'The start of something good' : 'Lovely to have you back'}</Eyebrow><h1>{mode === 'forgot' ? 'Forgot your password?' : isRegister ? 'Make room for more.' : 'Welcome back.'}</h1><p>{mode === 'forgot' ? 'Enter your email and we’ll help you get back to planning.' : isRegister ? 'Create your free account and keep all your travel plans together.' : 'Sign in to pick up right where your daydreams left off.'}</p>
    <form className="auth-form form-card" onSubmit={handleSubmit(onSubmit)}>{isRegister && <Field label="Your name" error={errors.name?.message}><input className="input" placeholder="Alex Traveller" {...register('name', { required: 'Please enter your name.' })} /></Field>}<Field label="Email address" error={errors.email?.message}><input className="input" type="email" placeholder="you@example.com" {...register('email', { required: 'Enter your email address.', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address.' } })} /></Field>{mode !== 'forgot' && <Field label="Password" error={errors.password?.message}><input className="input" type="password" placeholder="At least 8 characters" {...register('password', { required: 'Enter your password.', minLength: { value: 8, message: 'Use at least 8 characters.' } })} /></Field>}<button className="button button-primary full-button">{mode === 'forgot' ? 'Send reset link' : isRegister ? 'Create my account' : 'Sign in'} <ArrowRight size={16} /></button></form>
    <div className="auth-switch">{mode === 'forgot' ? <Link to="/login">Back to sign in</Link> : isRegister ? <>Already have an account? <Link to="/login">Sign in</Link></> : <>New to TravelMate? <Link to="/register">Create an account</Link></>}</div><div className="auth-demo"><ShieldCheck size={16} /> Demo mode: accounts stay on this device. Connect Supabase for hosted authentication.</div></div></Shell>
}

function NotFound() {
  return <Shell><div className="not-found"><span>404 · A little off the map</span><h1>This page took<br /><em>a detour.</em></h1><p>Let's get you back to somewhere lovely.</p><Link to="/" className="button button-primary">Back to the beginning <ArrowRight size={16} /></Link></div></Shell>
}

export default function App() {
  return <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/explore" element={<ExplorePage />} />
    <Route path="/destination/:id" element={<DestinationPage />} />
    <Route path="/trips" element={<TripsPage />} />
    <Route path="/create-trip" element={<CreateTripPage />} />
    <Route path="/trips/:id/itinerary" element={<ItineraryPage />} />
    <Route path="/trips/:id/budget" element={<BudgetPage />} />
    <Route path="/trips/:id/map" element={<MapPage />} />
    <Route path="/trips/:id/checklist" element={<ChecklistPage />} />
    <Route path="/wishlist" element={<WishlistPage />} />
    <Route path="/journal" element={<JournalPage />} />
    <Route path="/profile" element={<ProfilePage />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
}
