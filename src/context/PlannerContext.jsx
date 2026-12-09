import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { demoActivities, destinations } from '../data/destinations.js'

const STORAGE_KEY = 'travelmate:v1'
const initialState = {
  trips: [{
    id: 'trip-bali',
    name: 'A little Bali escape',
    destinationId: 'bali',
    startDate: '2027-03-12',
    endDate: '2027-03-19',
    travelers: 2,
    style: 'Slow travel',
    budget: 2400,
    accommodation: 'Boutique stay',
    transport: 'Scooter',
    description: 'A week to slow down, eat well, and explore the island.',
    status: 'upcoming',
    itinerary: [{ id: 'day-1', date: '2027-03-12', activities: demoActivities }],
    expenses: [],
    checklist: [
      { id: 'c1', text: 'Passport and travel documents', done: true, group: 'Documents' },
      { id: 'c2', text: 'Travel insurance details', done: false, group: 'Documents' },
      { id: 'c3', text: 'Comfortable walking shoes', done: false, group: 'Packing' },
      { id: 'c4', text: 'Sunscreen and after-sun care', done: false, group: 'Essentials' },
    ],
  }],
  wishlist: ['kyoto', 'kashmir'],
  journal: [],
  user: null,
  darkMode: false,
}

function readState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return initialState
    const parsed = JSON.parse(stored)
    return { ...initialState, ...parsed, trips: Array.isArray(parsed.trips) ? parsed.trips : initialState.trips }
  } catch (error) {
    console.error('Unable to load saved TravelMate data.', error)
    return initialState
  }
}

const PlannerContext = createContext(null)

export function PlannerProvider({ children }) {
  const [state, setState] = useState(readState)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (error) {
      console.error('Unable to save TravelMate data.', error)
      setToast({ type: 'error', message: 'Your browser could not save changes. Check available storage.' })
    }
  }, [state])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const value = useMemo(() => ({
    ...state,
    toast,
    notify: (message, type = 'success') => setToast({ message, type }),
    setDarkMode: () => setState((s) => ({ ...s, darkMode: !s.darkMode })),
    toggleWishlist: (id) => setState((s) => ({
      ...s,
      wishlist: s.wishlist.includes(id) ? s.wishlist.filter((item) => item !== id) : [...s.wishlist, id],
    })),
    addTrip: (trip) => {
      const created = {
        ...trip,
        id: `trip-${Date.now()}`,
        status: 'upcoming',
        itinerary: [],
        expenses: [],
        checklist: [],
      }
      setState((s) => ({ ...s, trips: [created, ...s.trips] }))
      return created
    },
    updateTrip: (id, updates) => setState((s) => ({
      ...s,
      trips: s.trips.map((trip) => trip.id === id ? { ...trip, ...updates } : trip),
    })),
    deleteTrip: (id) => setState((s) => ({ ...s, trips: s.trips.filter((trip) => trip.id !== id) })),
    setUser: (user) => setState((s) => ({ ...s, user })),
    addJournalEntry: (entry) => setState((s) => ({ ...s, journal: [{ ...entry, id: `memory-${Date.now()}` }, ...s.journal] })),
    updateJournalEntry: (id, updates) => setState((s) => ({
      ...s,
      journal: s.journal.map((entry) => entry.id === id ? { ...entry, ...updates } : entry),
    })),
    deleteJournalEntry: (id) => setState((s) => ({ ...s, journal: s.journal.filter((entry) => entry.id !== id) })),
    importData: (data) => {
      if (!data || !Array.isArray(data.trips) || !Array.isArray(data.wishlist)) throw new Error('This file is not a valid TravelMate backup.')
      setState((s) => ({ ...s, ...data }))
    },
    destinations,
  }), [state, toast])

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
}

export function usePlanner() {
  const context = useContext(PlannerContext)
  if (!context) throw new Error('usePlanner must be used inside PlannerProvider')
  return context
}
