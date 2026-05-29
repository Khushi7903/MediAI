import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/context/AuthContext'
import { aiApi, usersApi, appointmentsApi, prescriptionsApi, availabilityApi, reviewsApi, healthMetricsApi, chatApi } from '@/services/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Brain, Send, Activity, Stethoscope,
  Plus, X, AlertTriangle, CheckCircle, Calendar,
  Users, Clock, Search, MapPin, Heart, FileText, ChevronDown, ChevronUp,
  Star, TrendingUp, MessageSquare
} from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const TIME_SLOTS = [
  '09:00 AM','09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM',
  '12:00 PM','12:30 PM','02:00 PM','02:30 PM','03:00 PM','03:30 PM',
  '04:00 PM','04:30 PM','05:00 PM',
]

const COMMON_SYMPTOMS = ['Headache', 'Fever', 'Cough', 'Fatigue', 'Nausea', 'Dizziness', 'Chest Pain', 'Shortness of Breath', 'Sore Throat', 'Back Pain']

const METRIC_LABELS = {
  bp_systolic: 'BP Systolic', bp_diastolic: 'BP Diastolic',
  heart_rate: 'Heart Rate', glucose: 'Blood Glucose',
  weight: 'Weight', height: 'Height',
  temperature: 'Temperature', oxygen_saturation: 'Oxygen Sat.', bmi: 'BMI',
}
const METRIC_UNITS = {
  bp_systolic: 'mmHg', bp_diastolic: 'mmHg',
  heart_rate: 'bpm', glucose: 'mg/dL',
  weight: 'kg', height: 'cm',
  temperature: '°C', oxygen_saturation: '%', bmi: 'kg/m²',
}

const STATUS_LABEL = { pending: 'Pending', confirmed: 'Confirmed', cancelled: 'Cancelled', completed: 'Completed' }

// ─── Booking Modal ─────────────────────────────────────────────────────────────
function BookingModal({ doctor, onClose, onBooked }) {
  const today = new Date()
  today.setDate(today.getDate() + 1)
  const minDate = today.toISOString().split('T')[0]

  const [form, setForm] = useState({ appointment_date: minDate, appointment_time: '', reason: '' })
  const [bookedSlots, setBookedSlots] = useState([])
  const [availableSlots, setAvailableSlots] = useState(TIME_SLOTS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (form.appointment_date) {
      // Try to get real availability slots; fall back to static TIME_SLOTS
      availabilityApi.getAvailableSlots(doctor.id, form.appointment_date)
        .then(({ data }) => {
          if (data.all_slots && data.all_slots.length > 0) {
            setAvailableSlots(data.all_slots)
            setBookedSlots(data.booked_slots || [])
          } else {
            // Doctor hasn't set availability — use default slots + booked list
            setAvailableSlots(TIME_SLOTS)
            appointmentsApi.getBookedSlots(doctor.id, form.appointment_date)
              .then(({ data: d }) => setBookedSlots(d.booked_slots || []))
              .catch(() => setBookedSlots([]))
          }
        })
        .catch(() => {
          setAvailableSlots(TIME_SLOTS)
          appointmentsApi.getBookedSlots(doctor.id, form.appointment_date)
            .then(({ data: d }) => setBookedSlots(d.booked_slots || []))
            .catch(() => setBookedSlots([]))
        })
    }
  }, [form.appointment_date, doctor.id])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.appointment_time) { setError('Please select a time slot.'); return }
    setError('')
    setLoading(true)
    try {
      await appointmentsApi.book({ doctor_id: doctor.id, ...form })
      onBooked()
      onClose()
    } catch (err) {
      setError(err.response?.data?.detail || 'Booking failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const initials = doctor.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl border shadow-lg w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9">
              <AvatarFallback className="bg-gray-100 text-teal-700 text-sm font-semibold">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium text-gray-900 text-sm">{doctor.full_name}</p>
              <p className="text-xs text-gray-400">{doctor.specialization || 'General Medicine'}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="h-4 w-4" /></button>
        </div>

        <form onSubmit={submit} className="p-4 space-y-4">
          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg p-2">{error}</p>}

          <div className="space-y-1.5">
            <Label htmlFor="appt_date">Date</Label>
            <Input id="appt_date" type="date" min={minDate} value={form.appointment_date}
              onChange={e => setForm({ ...form, appointment_date: e.target.value, appointment_time: '' })} required />
          </div>

          <div className="space-y-1.5">
            <Label>Time</Label>
            <div className="grid grid-cols-3 gap-1.5 max-h-40 overflow-y-auto">
              {availableSlots.length === 0 ? (
                <p className="col-span-3 text-xs text-gray-400 text-center py-4">No slots available on this day</p>
              ) : availableSlots.map(slot => {
                const booked = bookedSlots.includes(slot)
                return (
                  <button key={slot} type="button" disabled={booked}
                    onClick={() => !booked && setForm({ ...form, appointment_time: slot })}
                    className={`py-1.5 rounded-md border text-xs font-medium transition-colors
                      ${booked ? 'bg-gray-50 text-gray-300 border-teal-50 cursor-not-allowed line-through'
                        : form.appointment_time === slot
                          ? 'bg-teal-600 text-white border-blue-600'
                          : 'text-gray-600 border-teal-100 hover:border-blue-300 hover:bg-gray-50'
                      }`}>
                    {slot}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason (optional)</Label>
            <Textarea id="reason" placeholder="Brief reason for your visit…" value={form.reason}
              onChange={e => setForm({ ...form, reason: e.target.value })} rows={2} />
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="submit" className="flex-1" disabled={loading || !form.appointment_time}>
              {loading ? 'Booking…' : 'Confirm'}
            </Button>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Doctor Card ───────────────────────────────────────────────────────────────
function DoctorCard({ doctor, onBook }) {
  const initials = doctor.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  return (
    <div className="flex items-center justify-between p-4 rounded-lg border bg-white hover:bg-gray-50 transition-colors">
      <div className="flex items-center gap-3">
        <Avatar className="h-10 w-10 flex-shrink-0">
          <AvatarFallback className="bg-gray-100 text-teal-700 text-sm font-semibold">{initials}</AvatarFallback>
        </Avatar>
        <div>
          <p className="font-medium text-gray-900 text-sm">{doctor.full_name}</p>
          <p className="text-xs text-gray-500">{doctor.specialization || 'General Medicine'}</p>
          {doctor.hospital && (
            <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
              <MapPin className="h-2.5 w-2.5" />{doctor.hospital}
            </p>
          )}
        </div>
      </div>
      <Button size="sm" variant="outline" onClick={() => onBook(doctor)}>Book</Button>
    </div>
  )
}

// ─── Find Doctors Panel ────────────────────────────────────────────────────────
function FindDoctors({ onBooked }) {
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [bookingDoctor, setBookingDoctor] = useState(null)

  useEffect(() => {
    setLoading(true)
    usersApi.getDoctors(search ? { search } : {})
      .then(({ data }) => setDoctors(data))
      .catch(() => setDoctors([]))
      .finally(() => setLoading(false))
  }, [search])

  return (
    <div>
      {bookingDoctor && (
        <BookingModal doctor={bookingDoctor} onClose={() => setBookingDoctor(null)}
          onBooked={() => { setBookingDoctor(null); onBooked() }} />
      )}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
        <Input placeholder="Search by specialization…" value={search}
          onChange={e => setSearch(e.target.value)} className="pl-9 text-sm" />
      </div>
      {loading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-gray-50 rounded-lg animate-pulse" />)}
        </div>
      ) : doctors.length === 0 ? (
        <p className="text-center text-gray-400 text-sm py-8">No doctors found{search ? ` for "${search}"` : ''}</p>
      ) : (
        <div className="space-y-2">
          {doctors.map(d => <DoctorCard key={d.id} doctor={d} onBook={setBookingDoctor} />)}
        </div>
      )}
    </div>
  )
}
// ─── Rate Appointment ──────────────────────────────────────────────────────────
function RateAppointment({ appointmentId, onSubmitted }) {
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const submit = async () => {
    if (!rating) return
    setLoading(true)
    try {
      await reviewsApi.create({ appointment_id: appointmentId, rating, comment })
      setSubmitted(true)
      onSubmitted?.()
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to submit review.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) return (
    <div className="mt-3 pt-3 border-t border-gray-50 flex items-center gap-2 text-green-600">
      <CheckCircle className="h-3.5 w-3.5" />
      <p className="text-xs font-medium">Thank you for your review!</p>
    </div>
  )

  return (
    <div className="mt-3 pt-3 border-t border-gray-50">
      <p className="text-xs text-gray-500 mb-2 font-medium">Rate your experience</p>
      <div className="flex gap-1 mb-2">
        {[1,2,3,4,5].map(n => (
          <button key={n} type="button"
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => setRating(n)}>
            <Star className={`h-5 w-5 transition-colors ${(hovered || rating) >= n ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} />
          </button>
        ))}
        {rating > 0 && <span className="text-xs text-gray-400 ml-1 self-center">{['','Poor','Fair','Good','Very Good','Excellent'][rating]}</span>}
      </div>
      <Input placeholder="Leave a comment (optional)…" value={comment}
        onChange={e => setComment(e.target.value)} className="text-xs mb-2 h-8" />
      <Button size="sm" onClick={submit} disabled={!rating || loading} className="h-7 text-xs">
        {loading ? 'Submitting…' : 'Submit Review'}
      </Button>
    </div>
  )
}

// ─── Chat Panel ────────────────────────────────────────────────────────────────
function ChatPanel({ appointmentId, currentUserId }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [connected, setConnected] = useState(false)
  const wsRef = useRef(null)
  const bottomRef = useRef(null)
  const seenIds = useRef(new Set())

  useEffect(() => {
    if (!open) return
    const ws = new WebSocket(chatApi.wsUrl(appointmentId))
    wsRef.current = ws
    ws.onopen = () => setConnected(true)
    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        if (data.type === 'history' || data.type === 'message') {
          if (data.id && seenIds.current.has(data.id)) return
          if (data.id) seenIds.current.add(data.id)
          setMessages(prev => [...prev, data])
        }
      } catch {}
    }
    ws.onclose = () => setConnected(false)
    ws.onerror = () => setConnected(false)
    return () => { ws.close(); wsRef.current = null; seenIds.current.clear(); setMessages([]) }
  }, [open, appointmentId])

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  const send = (e) => {
    e.preventDefault()
    if (!input.trim() || !connected || !wsRef.current) return
    wsRef.current.send(JSON.stringify({ content: input.trim() }))
    setInput('')
  }

  return (
    <div className="mt-2">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 text-xs text-teal-600 hover:text-teal-800 transition-colors">
        <MessageSquare className="h-3.5 w-3.5" />
        {open ? 'Close Chat' : 'Chat with Doctor'}
      </button>

      {open && (
        <div className="mt-2 border rounded-xl overflow-hidden shadow-sm">
          <div className="flex items-center justify-between px-3 py-2 bg-teal-50 border-b">
            <p className="text-xs font-semibold text-teal-700">Consultation Chat</p>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${connected ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
              {connected ? 'Connected' : 'Connecting…'}
            </span>
          </div>
          <div className="h-52 overflow-y-auto p-3 space-y-2 bg-white">
            {messages.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-10">No messages yet. Start the conversation!</p>
            )}
            {messages.map((m, i) => (
              <div key={m.id || i} className={`flex ${m.sender_id === currentUserId ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${m.sender_id === currentUserId ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
                  {m.sender_id !== currentUserId && (
                    <p className="text-[10px] font-semibold mb-0.5 opacity-70">{m.sender_name} · {m.sender_role}</p>
                  )}
                  <p>{m.content}</p>
                  <p className={`text-[10px] mt-1 ${m.sender_id === currentUserId ? 'text-teal-200' : 'text-gray-400'}`}>
                    {new Date(m.sent_at).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                  </p>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="border-t p-2 bg-white">
            <form onSubmit={send} className="flex gap-1.5">
              <Input value={input} onChange={e => setInput(e.target.value)}
                placeholder="Type a message…" className="flex-1 text-xs h-8" disabled={!connected} />
              <Button type="submit" size="sm" className="h-8 px-2.5" disabled={!input.trim() || !connected}>
                <Send className="h-3 w-3" />
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
// ─── My Appointments Panel ─────────────────────────────────────────────────────
function MyAppointments() {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [reviewedIds, setReviewedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [payingId, setPayingId] = useState(null)

  const fetchAll = () => {
    setLoading(true)
    Promise.all([
      appointmentsApi.myAppointments(),
      reviewsApi.myReviews().catch(() => ({ data: [] })),
    ]).then(([{ data: appts }, { data: revs }]) => {
      setAppointments(appts)
      setReviewedIds(new Set(revs.map(r => r.appointment_id)))
    }).catch(() => setAppointments([])).finally(() => setLoading(false))
  }

  useEffect(() => { fetchAll() }, [])

  const cancel = async (id) => {
    if (!confirm('Cancel this appointment?')) return
    await appointmentsApi.update(id, { status: 'cancelled' })
    fetchAll()
  }

  const handlePayment = async (appt) => {
    setPayingId(appt.id)
    try {
      const { data } = await appointmentsApi.createPaymentOrder(appt.id)
      if (data.demo) {
        // Demo mode: still mark as paid so the UI reflects it
        await appointmentsApi.markPaid(appt.id)
        fetchAppts()
        setPayingId(null)
        return
      }
      const options = {
        key: data.key,
        amount: data.amount,
        currency: data.currency,
        name: 'MediConnect',
        description: `Consultation fee — Dr. ${appt.doctor?.full_name}`,
        order_id: data.order_id,
        handler: async () => {
          try {
            await appointmentsApi.markPaid(appt.id)
          } finally {
            fetchAll()
            setPayingId(null)
          }
        },
        modal: { ondismiss: () => setPayingId(null) },
        prefill: { name: appt.patient?.full_name, email: appt.patient?.email },
        theme: { color: '#0f766e' },
      }
      const rzp = new window.Razorpay(options)
      rzp.open()
    } catch {
      alert('Could not initiate payment. Please try again.')
      setPayingId(null)
    }
  }

  if (loading) return <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400" /></div>

  if (appointments.length === 0) return (
    <div className="text-center py-10">
      <Calendar className="h-8 w-8 text-gray-300 mx-auto mb-2" />
      <p className="text-gray-400 text-sm">No appointments yet</p>
    </div>
  )

  return (
    <div className="space-y-3">
      {appointments.map(appt => (
        <div key={appt.id} className="rounded-xl border bg-white hover:shadow-sm transition-all p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <p className="font-medium text-gray-900 text-sm">{appt.doctor?.full_name}</p>
                <span className="text-xs text-gray-400">·</span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  appt.status === 'confirmed' ? 'bg-teal-50 text-teal-700' :
                  appt.status === 'cancelled' ? 'bg-red-50 text-red-600' :
                  appt.status === 'completed' ? 'bg-gray-100 text-gray-500' :
                  'bg-yellow-50 text-yellow-700'}`}>
                  {STATUS_LABEL[appt.status]}
                </span>
              </div>
              <p className="text-xs text-gray-500">{appt.doctor?.specialization || 'General Medicine'}</p>
              <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-400">
                <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{appt.appointment_date}</span>
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{appt.appointment_time}</span>
              </div>
              {appt.reason && <p className="text-xs text-gray-400 mt-1 italic">"{appt.reason}"</p>}
              {appt.doctor_notes && (
                <p className="text-xs text-teal-700 mt-1.5 bg-teal-50 rounded px-2 py-1 border border-teal-100">{appt.doctor_notes}</p>
              )}
            </div>
            {(appt.status === 'pending' || appt.status === 'confirmed') && (
              <button onClick={() => cancel(appt.id)} className="text-xs text-gray-400 hover:text-red-500 transition-colors shrink-0">
                Cancel
              </button>
            )}
          </div>

          {/* Confirmed: Meet link + Payment */}
          {appt.status === 'confirmed' && (
            <div className="mt-3 pt-3 border-t border-teal-50 space-y-2">
              {appt.meet_link && (
                <a href={appt.meet_link} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 w-full justify-center rounded-lg bg-teal-50 border border-teal-200 text-teal-700 text-xs font-medium py-2 hover:bg-teal-100 transition-colors">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"/>
                  </svg>
                  Join Google Meet — {appt.meet_link.replace('https://meet.google.com/', '')}
                </a>
              )}
              {appt.is_paid ? (
                <div className="flex items-center gap-2 w-full justify-center rounded-lg bg-green-50 border border-green-200 text-green-700 text-xs font-semibold py-2">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                  </svg>
                  Consultation Fee Paid — ₹500
                </div>
              ) : (
                <button onClick={() => handlePayment(appt)} disabled={payingId === appt.id}
                  className="flex items-center gap-2 w-full justify-center rounded-lg bg-blue-600 text-white text-xs font-medium py-2 hover:bg-blue-700 transition-colors disabled:opacity-60">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"/>
                  </svg>
                  {payingId === appt.id ? 'Processing…' : 'Pay Consultation Fee — ₹500'}
                </button>
              )}
            </div>
          )}

          {/* Chat: for pending and confirmed appointments */}
          {(appt.status === 'confirmed' || appt.status === 'pending') && (
            <div className="pt-2 border-t border-gray-50 mt-2">
              <ChatPanel appointmentId={appt.id} currentUserId={user?.id} />
            </div>
          )}

          {/* Rate: completed appointments without a review */}
          {appt.status === 'completed' && !reviewedIds.has(appt.id) && (
            <RateAppointment
              appointmentId={appt.id}
              onSubmitted={() => setReviewedIds(prev => new Set([...prev, appt.id]))}
            />
          )}
          {appt.status === 'completed' && reviewedIds.has(appt.id) && (
            <div className="mt-3 pt-3 border-t border-gray-50 flex items-center gap-1.5 text-green-600">
              <CheckCircle className="h-3 w-3" />
              <p className="text-xs">Review submitted</p>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ─── AI Chat ───────────────────────────────────────────────────────────────────
function AIChat({ user }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: `Hi ${user?.full_name?.split(' ')[0] || 'there'}! I'm your AI health assistant. Ask me anything about your health.` }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async (e) => {
    e.preventDefault()
    if (!input.trim() || loading) return
    const userMsg = { role: 'user', content: input.trim() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    try {
      const { data } = await aiApi.chat(input.trim(), messages.slice(-8))
      setMessages(prev => [...prev, { role: 'assistant', content: data.response }])
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Something went wrong. Please try again.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-[460px]">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm leading-relaxed ${msg.role === 'user' ? 'bg-teal-600 text-white' : 'bg-gray-100 text-teal-800'}`}>
              {msg.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-1 px-3 py-2 bg-gray-100 rounded-xl w-fit">
            {[0,1,2].map(i => <div key={i} className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />)}
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="border-t p-3">
        <form onSubmit={send} className="flex gap-2">
          <Input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask a health question…" className="flex-1 text-sm" disabled={loading} />
          <Button type="submit" size="sm" disabled={loading || !input.trim()}><Send className="h-3.5 w-3.5" /></Button>
        </form>
        <p className="text-xs text-gray-400 mt-1.5 text-center">For informational purposes only. Not medical advice.</p>
      </div>
    </div>
  )
}

// ─── Symptom Checker ───────────────────────────────────────────────────────────
function SymptomChecker() {
  const [symptoms, setSymptoms] = useState([])
  const [custom, setCustom] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [graphStep, setGraphStep] = useState(null)  // tracks which LangGraph node is running

  const GRAPH_STEPS = [
    { id: 'assess',    label: 'Assessing severity…' },
    { id: 'analyze',   label: 'Analysing conditions…' },
    { id: 'recommend', label: 'Generating recommendations…' },
  ]

  const SEVERITY_META = {
    mild:      { color: 'bg-green-100 text-green-700 border-green-300',  label: 'Mild' },
    moderate:  { color: 'bg-yellow-100 text-yellow-700 border-yellow-300', label: 'Moderate' },
    severe:    { color: 'bg-orange-100 text-orange-700 border-orange-300', label: 'Severe' },
    emergency: { color: 'bg-red-100 text-red-700 border-red-300',        label: '⚠️ Emergency' },
    unknown:   { color: 'bg-gray-100 text-gray-600 border-gray-300',     label: 'Unknown' },
  }

  const add = (s) => { if (!symptoms.includes(s)) setSymptoms([...symptoms, s]) }
  const remove = (s) => setSymptoms(symptoms.filter(x => x !== s))
  const addCustom = () => { if (custom.trim() && !symptoms.includes(custom.trim())) { add(custom.trim()); setCustom('') } }

  const analyze = async () => {
    if (!symptoms.length) return
    setLoading(true)
    setResult(null)

    // Simulate LangGraph step progression in the UI
    const stepDelay = (ms) => new Promise(r => setTimeout(r, ms))
    const runSteps = async () => {
      for (const step of GRAPH_STEPS) {
        setGraphStep(step.id)
        await stepDelay(900)
      }
    }
    const stepsPromise = runSteps()

    try {
      const { data } = await aiApi.checkSymptoms(symptoms)
      await stepsPromise
      setResult(data)
    } catch {
      setResult({ error: 'Analysis failed. Please try again.' })
    } finally {
      setLoading(false)
      setGraphStep(null)
    }
  }

  const severity = result?.severity
  const severityMeta = SEVERITY_META[severity] || SEVERITY_META.unknown

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Select symptoms:</p>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {COMMON_SYMPTOMS.map(s => (
            <button key={s} onClick={() => add(s)}
              className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${symptoms.includes(s) ? 'bg-teal-600 text-white border-teal-600' : 'text-gray-600 dark:text-gray-300 border-teal-100 dark:border-teal-900/40 hover:border-gray-400 dark:hover:border-gray-500'}`}>
              {s}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input value={custom} onChange={e => setCustom(e.target.value)} placeholder="Add custom symptom…"
            onKeyDown={e => e.key === 'Enter' && addCustom()} className="text-sm" />
          <Button type="button" variant="outline" size="sm" onClick={addCustom} disabled={!custom.trim()}><Plus className="h-3.5 w-3.5" /></Button>
        </div>
      </div>

      {symptoms.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {symptoms.map(s => (
            <span key={s} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-50 dark:bg-gray-800 text-teal-800 dark:text-teal-300 text-xs border border-teal-100 dark:border-teal-900/40 cursor-pointer" onClick={() => remove(s)}>
              {s} <X className="h-2.5 w-2.5" />
            </span>
          ))}
        </div>
      )}

      <Button onClick={analyze} disabled={!symptoms.length || loading} className="w-full" size="sm">
        {loading ? 'Analysing via LangGraph…' : 'Analyse with AI'}
      </Button>

      {/* LangGraph pipeline progress */}
      {loading && (
        <div className="rounded-lg border dark:border-gray-700 p-3 bg-gray-50 dark:bg-gray-800/50">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">LangGraph pipeline</p>
          <div className="flex items-center gap-2">
            {GRAPH_STEPS.map((step, i) => {
              const stepOrder = GRAPH_STEPS.findIndex(s => s.id === graphStep)
              const isDone = stepOrder > i
              const isActive = graphStep === step.id
              return (
                <div key={step.id} className="flex items-center gap-1">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                    isDone ? 'bg-teal-600 text-white' : isActive ? 'bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 ring-2 ring-teal-400 animate-pulse' : 'bg-gray-200 dark:bg-gray-700 text-gray-400'
                  }`}>
                    {isDone ? '✓' : i + 1}
                  </div>
                  <span className={`text-xs ${isActive ? 'text-teal-700 dark:text-teal-300 font-medium' : 'text-gray-400 dark:text-gray-500'}`}>
                    {step.label.replace('…', '')}
                  </span>
                  {i < GRAPH_STEPS.length - 1 && <span className="text-gray-300 dark:text-gray-600 text-xs">›</span>}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {result && !result.error && (
        <div className="space-y-3 border-t dark:border-gray-700 pt-4 text-sm">
          {/* Severity badge */}
          {severity && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Severity:</span>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${severityMeta.color}`}>
                {severityMeta.label}
              </span>
              <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto italic">
                Powered by LangGraph + Gemini
              </span>
            </div>
          )}
          <div>
            <p className="font-medium text-teal-700 dark:text-teal-400 mb-1">Analysis</p>
            <p className="text-gray-600 dark:text-gray-300">{result.analysis}</p>
          </div>
          {result.possible_conditions?.length > 0 && (
            <div>
              <p className="font-medium text-teal-700 dark:text-teal-400 mb-1">Possible conditions</p>
              <ul className="space-y-0.5">
                {result.possible_conditions.map((c, i) => <li key={i} className="text-gray-600 dark:text-gray-300 text-xs">· {c}</li>)}
              </ul>
            </div>
          )}
          <div>
            <p className="font-medium text-teal-700 dark:text-teal-400 mb-1">Recommendations</p>
            <p className="text-gray-600 dark:text-gray-300 whitespace-pre-line">{result.recommendations}</p>
          </div>
          {result.disclaimer && (
            <p className={`text-xs italic ${severity === 'emergency' ? 'text-red-600 font-medium' : 'text-gray-400 dark:text-gray-500'}`}>
              {result.disclaimer}
            </p>
          )}
        </div>
      )}
      {result?.error && <p className="text-sm text-red-600">{result.error}</p>}
    </div>
  )
}

// ─── Health Metrics Tracker ────────────────────────────────────────────────────
function HealthMetricsTracker() {
  const [metrics, setMetrics] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedType, setSelectedType] = useState('heart_rate')
  const [form, setForm] = useState({ metric_type: 'heart_rate', value: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const fetchMetrics = () => {
    setLoading(true)
    healthMetricsApi.getAll()
      .then(({ data }) => setMetrics(data))
      .catch(() => setMetrics([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchMetrics() }, [])

  const logMetric = async (e) => {
    e.preventDefault()
    if (!form.value) return
    setSaving(true)
    try {
      await healthMetricsApi.log({ metric_type: form.metric_type, value: parseFloat(form.value), notes: form.notes })
      setSelectedType(form.metric_type)
      setForm({ ...form, value: '', notes: '' })
      fetchMetrics()
    } catch { alert('Failed to save metric.') }
    finally { setSaving(false) }
  }

  const deleteMetric = async (id) => {
    setDeletingId(id)
    try {
      await healthMetricsApi.delete(id)
      setMetrics(prev => prev.filter(m => m.id !== id))
    } catch {}
    finally { setDeletingId(null) }
  }

  const chartData = metrics
    .filter(m => m.metric_type === selectedType)
    .map(m => ({
      date: new Date(m.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: m.value,
    }))

  const typesWithData = [...new Set(metrics.map(m => m.metric_type))]

  return (
    <div className="space-y-5">
      {/* Log Form */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="h-4 w-4 text-teal-600" />
          <h3 className="font-medium text-gray-900 text-sm">Health Metrics</h3>
        </div>
        <form onSubmit={logMetric} className="bg-gray-50 rounded-xl p-3 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Metric</Label>
              <select
                value={form.metric_type}
                onChange={e => { setForm({ ...form, metric_type: e.target.value }); setSelectedType(e.target.value) }}
                className="w-full border rounded-md h-9 px-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-teal-400"
              >
                {Object.entries(METRIC_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Value ({METRIC_UNITS[form.metric_type]})</Label>
              <Input type="number" step="0.1" placeholder="0.0" value={form.value}
                onChange={e => setForm({ ...form, value: e.target.value })} className="text-sm" required />
            </div>
          </div>
          <Input placeholder="Notes (optional)" value={form.notes}
            onChange={e => setForm({ ...form, notes: e.target.value })} className="text-xs" />
          <Button type="submit" size="sm" disabled={saving || !form.value} className="w-full">
            {saving ? 'Logging…' : 'Log Metric'}
          </Button>
        </form>
      </div>

      {loading ? (
        <div className="flex justify-center py-4"><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400" /></div>
      ) : metrics.length === 0 ? (
        <p className="text-center text-xs text-gray-400 py-6">No metrics logged yet. Start tracking your health!</p>
      ) : (
        <>
          {/* Metric type filter pills */}
          <div className="flex flex-wrap gap-1.5">
            {typesWithData.map(k => (
              <button key={k} onClick={() => setSelectedType(k)}
                className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${selectedType === k ? 'bg-teal-600 text-white border-teal-600' : 'text-gray-600 border-gray-200 hover:border-teal-300'}`}>
                {METRIC_LABELS[k]}
                <span className="ml-1 opacity-60">({metrics.filter(m => m.metric_type === k).length})</span>
              </button>
            ))}
          </div>

          {/* Chart */}
          {chartData.length > 0 && (
            <div className="bg-white rounded-xl border p-3">
              <p className="text-xs font-medium text-gray-600 mb-2">
                {METRIC_LABELS[selectedType]} Trend <span className="text-gray-400">({METRIC_UNITS[selectedType]})</span>
              </p>
              <ResponsiveContainer width="100%" height={150}>
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip contentStyle={{ fontSize: '11px', borderRadius: '8px', border: '1px solid #e5e7eb' }}
                    formatter={val => [`${val} ${METRIC_UNITS[selectedType]}`, METRIC_LABELS[selectedType]]} />
                  <Line type="monotone" dataKey="value" stroke="#0f766e" strokeWidth={2} dot={{ r: 3, fill: '#0f766e' }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Recent entries list */}
          <div>
            <p className="text-xs text-gray-400 mb-2">Recent entries for {METRIC_LABELS[selectedType]}:</p>
            <div className="space-y-1.5 max-h-52 overflow-y-auto">
              {metrics.filter(m => m.metric_type === selectedType).slice().reverse().map(m => (
                <div key={m.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-gray-50 border">
                  <div>
                    <span className="text-sm font-semibold text-gray-900">{m.value} <span className="text-xs font-normal text-gray-400">{m.unit}</span></span>
                    {m.notes && <span className="text-xs text-gray-400 ml-2">· {m.notes}</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400">
                      {new Date(m.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <button onClick={() => deleteMetric(m.id)} disabled={deletingId === m.id}
                      className="text-gray-300 hover:text-red-400 transition-colors disabled:opacity-40">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// ─── Medical History ───────────────────────────────────────────────────────────
function MedicalHistory({ user, onUpdated }) {
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    date_of_birth: user?.date_of_birth || '',
    blood_group: user?.blood_group || '',
    allergies: user?.allergies || '',
    medical_history: user?.medical_history || '',
    emergency_contact: user?.emergency_contact || '',
  })

  const save = async () => {
    setSaving(true)
    try {
      await usersApi.updateMe(form)
      onUpdated()
      setEditing(false)
    } catch {
      alert('Failed to save. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Heart className="h-4 w-4 text-teal-600" />
          <h3 className="font-medium text-gray-900 text-sm">Medical Profile</h3>
        </div>
        {!editing ? (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Edit</Button>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
            <Button size="sm" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Date of Birth</Label>
              <Input type="date" value={form.date_of_birth}
                onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Blood Group</Label>
              <select
                value={form.blood_group}
                onChange={e => setForm({ ...form, blood_group: e.target.value })}
                className="w-full border rounded-md h-9 px-3 text-sm focus:outline-none focus:ring-1 focus:ring-teal-400"
              >
                <option value="">Select…</option>
                {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Allergies</Label>
            <Input placeholder="e.g. Penicillin, Peanuts" value={form.allergies}
              onChange={e => setForm({ ...form, allergies: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Medical History</Label>
            <Textarea placeholder="Past conditions, surgeries, medications…" rows={3}
              value={form.medical_history}
              onChange={e => setForm({ ...form, medical_history: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Emergency Contact</Label>
            <Input placeholder="Name and phone number" value={form.emergency_contact}
              onChange={e => setForm({ ...form, emergency_contact: e.target.value })} />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {[
            { label: 'Date of Birth', value: form.date_of_birth },
            { label: 'Blood Group', value: form.blood_group },
            { label: 'Allergies', value: form.allergies },
            { label: 'Medical History', value: form.medical_history },
            { label: 'Emergency Contact', value: form.emergency_contact },
          ].map(({ label, value }) => (
            <div key={label} className="flex gap-3 py-2 border-b border-gray-50 last:border-0">
              <span className="text-xs text-gray-400 w-36 shrink-0">{label}</span>
              <span className="text-sm text-gray-800 flex-1">
                {value || <span className="text-gray-300 italic">Not set</span>}
              </span>
            </div>
          ))}
          {!form.date_of_birth && !form.blood_group && !form.allergies && !form.medical_history && (
            <p className="text-xs text-gray-400 text-center py-4">
              Keep your medical profile up to date so doctors can provide better care.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

// ─── My Prescriptions ──────────────────────────────────────────────────────────
function MyPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    prescriptionsApi.myPrescriptions()
      .then(({ data }) => setPrescriptions(data))
      .catch(() => setPrescriptions([]))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex justify-center py-8">
      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400" />
    </div>
  )

  if (prescriptions.length === 0) return (
    <div className="text-center py-10">
      <FileText className="h-8 w-8 text-gray-200 mx-auto mb-2" />
      <p className="text-gray-400 text-sm">No prescriptions yet</p>
      <p className="text-xs text-gray-300 mt-1">Prescriptions will appear here after your appointments</p>
    </div>
  )

  return (
    <div className="space-y-3">
      {prescriptions.map(rx => (
        <div key={rx.id} className="rounded-xl border bg-white p-4">
          <div
            className="flex items-center justify-between cursor-pointer"
            onClick={() => setExpanded(expanded === rx.id ? null : rx.id)}
          >
            <div>
              <p className="font-medium text-gray-900 text-sm">
                {rx.diagnosis || 'Prescription'}
              </p>
              <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-400">
                <span>Dr. {rx.doctor?.full_name}</span>
                <span>·</span>
                <span>{new Date(rx.created_at).toLocaleDateString()}</span>
              </div>
            </div>
            {expanded === rx.id ? (
              <ChevronUp className="h-4 w-4 text-gray-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-gray-400" />
            )}
          </div>

          {expanded === rx.id && (
            <div className="mt-3 pt-3 border-t border-gray-50 space-y-2.5 text-sm">
              {rx.medications && (
                <div>
                  <p className="text-xs font-semibold text-teal-600 mb-1">Medications</p>
                  <p className="text-gray-700 whitespace-pre-line leading-relaxed">{rx.medications}</p>
                </div>
              )}
              {rx.instructions && (
                <div>
                  <p className="text-xs font-semibold text-teal-600 mb-1">Instructions</p>
                  <p className="text-gray-700 whitespace-pre-line leading-relaxed">{rx.instructions}</p>
                </div>
              )}
              {rx.follow_up_date && (
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                  <Calendar className="h-3.5 w-3.5 text-amber-500" />
                  <p className="text-xs text-amber-700 font-medium">Follow-up: {rx.follow_up_date}</p>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ─── Main Dashboard ────────────────────────────────────────────────────────────
export default function PatientDashboard() {
  const { user, refreshUser } = useAuth()
  const [apptCount, setApptCount] = useState(0)
  const [activeTab, setActiveTab] = useState('chat')

  const refreshApptCount = () => {
    appointmentsApi.myAppointments()
      .then(({ data }) => setApptCount(data.filter(a => a.status === 'pending' || a.status === 'confirmed').length))
      .catch(() => {})
  }

  useEffect(() => { refreshApptCount() }, [])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            Hello, {user?.full_name?.split(' ')[0] || 'there'}
          </h1>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-0.5">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4 w-full grid grid-cols-4 sm:grid-cols-7 h-auto gap-0.5">
            <TabsTrigger value="chat" className="text-xs py-1.5">AI Chat</TabsTrigger>
            <TabsTrigger value="symptoms" className="text-xs py-1.5">Symptoms</TabsTrigger>
            <TabsTrigger value="doctors" className="text-xs py-1.5">Doctors</TabsTrigger>
            <TabsTrigger value="appointments" className="text-xs py-1.5 relative">
              Appointments
              {apptCount > 0 && <span className="ml-1 bg-teal-600 text-white text-[10px] rounded-full px-1">{apptCount}</span>}
            </TabsTrigger>
            <TabsTrigger value="prescriptions" className="text-xs py-1.5">Prescriptions</TabsTrigger>
            <TabsTrigger value="metrics" className="text-xs py-1.5">Metrics</TabsTrigger>
            <TabsTrigger value="health" className="text-xs py-1.5">Health Profile</TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-0"><AIChat user={user} /></CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="symptoms" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-4"><SymptomChecker /></CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="doctors" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-4">
                <FindDoctors onBooked={() => { refreshApptCount(); setActiveTab('appointments') }} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appointments" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-4"><MyAppointments /></CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="prescriptions" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-4"><MyPrescriptions /></CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="metrics" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-4"><HealthMetricsTracker /></CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="health" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-4">
                <MedicalHistory user={user} onUpdated={refreshUser} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
