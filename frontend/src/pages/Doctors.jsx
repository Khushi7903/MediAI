import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { usersApi, reviewsApi } from '@/services/api'
import { useAuth } from '@/context/AuthContext'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Search, Stethoscope, Building2, Clock, Star, Filter, X } from 'lucide-react'

const SPECIALIZATIONS = [
  'All',
  'General Medicine',
  'Cardiology',
  'Dermatology',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Psychiatry',
  'Gynecology',
  'Oncology',
  'ENT',
  'Ophthalmology',
]

function DoctorCard({ doctor, rating, onBook }) {
  const initials = doctor.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  const avg = rating?.average_rating
  const count = rating?.total_reviews

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow p-5 flex flex-col gap-4">
      <div className="flex items-start gap-4">
        <Avatar className="h-14 w-14 shrink-0">
          <AvatarFallback className="bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 text-lg font-bold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-base leading-tight">
            Dr. {doctor.full_name}
          </h3>
          <div className="flex items-center gap-1.5 mt-1">
            <Stethoscope className="h-3.5 w-3.5 text-teal-600 shrink-0" />
            <span className="text-sm text-teal-700 dark:text-teal-400 font-medium truncate">
              {doctor.specialization || 'General Medicine'}
            </span>
          </div>
          {doctor.hospital && (
            <div className="flex items-center gap-1.5 mt-1">
              <Building2 className="h-3.5 w-3.5 text-gray-400 shrink-0" />
              <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{doctor.hospital}</span>
            </div>
          )}
        </div>
        <Badge className="bg-teal-50 text-teal-700 border-teal-200 text-xs shrink-0">
          ₹500
        </Badge>
      </div>

      {doctor.bio && (
        <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-2">{doctor.bio}</p>
      )}

      <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-3 text-xs text-gray-400 dark:text-gray-500">
          {doctor.years_of_experience && (
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {doctor.years_of_experience} yrs exp
            </span>
          )}
          <span className="flex items-center gap-1">
            <Star className={`h-3.5 w-3.5 ${avg ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
            {avg ? `${avg} (${count})` : 'No reviews yet'}
          </span>
        </div>
        <Button
          size="sm"
          className="bg-teal-600 hover:bg-teal-700 text-white text-xs h-8 px-4"
          onClick={() => onBook(doctor)}
        >
          Book Appointment
        </Button>
      </div>
    </div>
  )
}

export default function Doctors() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [doctors, setDoctors] = useState([])
  const [ratings, setRatings] = useState({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedSpec, setSelectedSpec] = useState('All')
  const [searchInput, setSearchInput] = useState('')

  const fetchDoctors = async (params = {}) => {
    setLoading(true)
    try {
      const { data } = await usersApi.getDoctors(params)
      setDoctors(data)
      // Fetch ratings for all returned doctors
      if (data.length > 0) {
        reviewsApi.getBulkSummaries(data.map(d => d.id))
          .then(({ data: r }) => setRatings(r))
          .catch(() => {})
      }
    } catch {
      setDoctors([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDoctors()
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    const params = {}
    if (searchInput.trim()) params.search = searchInput.trim()
    if (selectedSpec !== 'All') params.specialization = selectedSpec
    fetchDoctors(params)
    setSearch(searchInput.trim())
  }

  const handleSpecChange = (spec) => {
    setSelectedSpec(spec)
    const params = {}
    if (searchInput.trim()) params.search = searchInput.trim()
    if (spec !== 'All') params.specialization = spec
    fetchDoctors(params)
  }

  const clearSearch = () => {
    setSearchInput('')
    setSearch('')
    setSelectedSpec('All')
    fetchDoctors()
  }

  const handleBook = (doctor) => {
    if (!user) {
      navigate('/login')
      return
    }
    if (user.role !== 'patient') return
    navigate('/dashboard/patient', { state: { bookDoctor: doctor } })
  }

  const hasFilters = search || selectedSpec !== 'All'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Hero */}
      <div className="bg-gradient-to-br from-teal-700 to-teal-500 dark:from-teal-900 dark:to-teal-700 text-white py-14 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">Find a Doctor</h1>
          <p className="text-teal-100 text-base mb-8">
            Search from our network of verified specialists and book an appointment instantly.
          </p>
          {/* Search bar */}
          <form onSubmit={handleSearch} className="flex gap-2 max-w-lg mx-auto">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                placeholder="Search by name, specialty, hospital…"
                className="w-full pl-9 pr-4 py-2.5 rounded-lg text-sm text-gray-900 bg-white border-0 focus:outline-none focus:ring-2 focus:ring-white/50"
              />
            </div>
            <Button type="submit" className="bg-white text-teal-700 hover:bg-teal-50 font-semibold shrink-0">
              Search
            </Button>
          </form>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Specialty filter pills */}
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          <Filter className="h-4 w-4 text-gray-400 shrink-0" />
          {SPECIALIZATIONS.map(spec => (
            <button
              key={spec}
              onClick={() => handleSpecChange(spec)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
                selectedSpec === spec
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-teal-400 hover:text-teal-600 dark:hover:text-teal-400'
              }`}
            >
              {spec}
            </button>
          ))}
          {hasFilters && (
            <button
              onClick={clearSearch}
              className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-red-50 text-red-500 border border-red-200 hover:bg-red-100"
            >
              <X className="h-3 w-3" /> Clear
            </button>
          )}
        </div>

        {/* Results header */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {loading ? 'Searching…' : `${doctors.length} doctor${doctors.length !== 1 ? 's' : ''} found`}
            {search && <span className="text-teal-600 font-medium"> for "{search}"</span>}
          </p>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white dark:bg-gray-900 rounded-xl border dark:border-gray-700 p-5 animate-pulse">
                <div className="flex gap-3">
                  <div className="h-14 w-14 rounded-full bg-gray-100" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="h-4 bg-gray-100 rounded w-3/4" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : doctors.length === 0 ? (
          <div className="text-center py-16">
            <Stethoscope className="h-12 w-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">No doctors found</p>
            <p className="text-sm text-gray-400 mt-1">Try a different search term or specialty</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={clearSearch}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {doctors.map(doc => (
              <DoctorCard key={doc.id} doctor={doc} rating={ratings[String(doc.id)]} onBook={handleBook} />
            ))}
          </div>
        )}

        {!user && doctors.length > 0 && (
          <p className="text-center text-sm text-gray-400 mt-8">
            <button onClick={() => navigate('/login')} className="text-teal-600 font-medium hover:underline">Log in</button>
            {' '}or{' '}
            <button onClick={() => navigate('/signup')} className="text-teal-600 font-medium hover:underline">create an account</button>
            {' '}to book an appointment
          </p>
        )}
      </div>
    </div>
  )
}
