import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/context/AuthContext'
import { articlesApi, appointmentsApi, prescriptionsApi, availabilityApi, reviewsApi, chatApi } from '@/services/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Calendar, Clock, FileText, Plus, Eye, X, Settings, MessageSquare, Star, Send } from 'lucide-react'
import { Link } from 'react-router-dom'

const STATUS_LABEL = { pending: 'Pending', confirmed: 'Confirmed', cancelled: 'Cancelled', completed: 'Completed' }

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
        {open ? 'Close Chat' : 'Chat with Patient'}
      </button>

      {open && (
        <div className="mt-2 border rounded-xl overflow-hidden shadow-sm">
          <div className="flex items-center justify-between px-3 py-2 bg-teal-50 border-b">
            <p className="text-xs font-semibold text-teal-700">Consultation Chat</p>
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
              connected ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'
            }`}>{connected ? 'Connected' : 'Connecting…'}</span>
          </div>
          <div className="h-52 overflow-y-auto p-3 space-y-2 bg-white">
            {messages.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-10">No messages yet.</p>
            )}
            {messages.map((m, i) => (
              <div key={m.id || i} className={`flex ${m.sender_id === currentUserId ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${
                  m.sender_id === currentUserId ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-700'
                }`}>
                  {m.sender_id !== currentUserId && (
                    <p className="text-[10px] font-semibold mb-0.5 opacity-70">{m.sender_name}</p>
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

// ─── My Reviews ────────────────────────────────────────────────────────────────
function MyReviews({ doctorId }) {
  const [reviews, setReviews] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!doctorId) return
    Promise.all([
      reviewsApi.getDoctorReviews(doctorId),
      reviewsApi.getDoctorSummary(doctorId),
    ]).then(([{ data: revs }, { data: sum }]) => {
      setReviews(revs)
      setSummary(sum)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [doctorId])

  if (loading) return <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400" /></div>

  return (
    <div className="space-y-4">
      {summary && summary.total_reviews > 0 && (
        <div className="bg-teal-50 rounded-xl p-4 flex items-center gap-4">
          <div className="text-center">
            <p className="text-3xl font-bold text-teal-700">{summary.average_rating.toFixed(1)}</p>
            <div className="flex gap-0.5 justify-center mt-1">
              {[1,2,3,4,5].map(n => (
                <Star key={n} className={`h-3.5 w-3.5 ${summary.average_rating >= n ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} />
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-1">{summary.total_reviews} review{summary.total_reviews !== 1 ? 's' : ''}</p>
          </div>
          <div className="flex-1 space-y-1">
            {[5,4,3,2,1].map(n => {
              const count = summary.rating_breakdown[n] || 0
              const pct = summary.total_reviews ? Math.round((count / summary.total_reviews) * 100) : 0
              return (
                <div key={n} className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 w-4">{n}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                    <div className="bg-yellow-400 h-1.5 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs text-gray-400 w-6">{count}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {reviews.length === 0 ? (
        <div className="text-center py-8">
          <Star className="h-8 w-8 text-gray-200 mx-auto mb-2" />
          <p className="text-gray-400 text-sm">No reviews yet</p>
          <p className="text-xs text-gray-300 mt-1">Reviews from patients will appear here after completed appointments</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map(r => (
            <div key={r.id} className="rounded-xl border bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-gray-900">{r.patient_name || 'Anonymous'}</p>
                  <div className="flex gap-0.5 mt-1">
                    {[1,2,3,4,5].map(n => (
                      <Star key={n} className={`h-3.5 w-3.5 ${r.rating >= n ? 'fill-yellow-400 text-yellow-400' : 'text-gray-200'}`} />
                    ))}
                  </div>
                </div>
                <span className="text-xs text-gray-400">{new Date(r.created_at).toLocaleDateString()}</span>
              </div>
              {r.comment && <p className="text-sm text-gray-600 mt-2 leading-relaxed">"{r.comment}"</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function AppointmentManager({ currentUserId }) {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [notesModal, setNotesModal] = useState(null)
  const [notesText, setNotesText] = useState('')

  const fetchAppts = () => {
    appointmentsApi.myAppointments()
      .then(({ data }) => setAppointments(data))
      .catch(() => setAppointments([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchAppts() }, [])

  const updateStatus = async (id, status) => {
    await appointmentsApi.update(id, { status })
    fetchAppts()
  }

  const saveNotes = async () => {
    await appointmentsApi.update(notesModal.appt.id, { doctor_notes: notesText })
    setNotesModal(null)
    fetchAppts()
  }

  const counts = appointments.reduce((acc, a) => { acc[a.status] = (acc[a.status] || 0) + 1; return acc }, {})
  const filtered = filter === 'all' ? appointments : appointments.filter(a => a.status === filter)

  return (
    <div>
      {notesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl border shadow-lg w-full max-w-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-medium text-gray-900 text-sm">Add Note</p>
              <button onClick={() => setNotesModal(null)}><X className="h-4 w-4 text-gray-400" /></button>
            </div>
            <p className="text-xs text-gray-500">
              {notesModal.appt.patient?.full_name} · {notesModal.appt.appointment_date} {notesModal.appt.appointment_time}
            </p>
            <textarea
              className="w-full border rounded-lg p-3 text-sm min-h-[90px] focus:outline-none focus:ring-1 focus:ring-blue-400"
              placeholder="Clinical notes or recommendations…"
              value={notesText}
              onChange={e => setNotesText(e.target.value)}
            />
            <div className="flex gap-2">
              <Button className="flex-1" size="sm" onClick={saveNotes}>Save</Button>
              <Button variant="outline" size="sm" onClick={() => setNotesModal(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-1.5 mb-4 flex-wrap">
        {[['all', 'All'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['completed', 'Done'], ['cancelled', 'Cancelled']].map(([val, label]) => (
          <button key={val} onClick={() => setFilter(val)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${filter === val ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {label}{val !== 'all' && counts[val] ? ` (${counts[val]})` : ''}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400" /></div>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-400 text-sm py-8">No appointments</p>
      ) : (
        <div className="space-y-2">
          {filtered.map(appt => {
            const pInitials = appt.patient?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
            return (
              <div key={appt.id} className="flex items-start gap-3 p-4 rounded-lg border bg-white hover:bg-gray-50 transition-colors">
                <Avatar className="h-9 w-9 flex-shrink-0">
                  <AvatarFallback className="bg-gray-100 text-teal-700 text-xs font-semibold">{pInitials}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 text-sm">{appt.patient?.full_name}</p>
                    <span className={`text-xs font-medium ${appt.status === 'confirmed' ? 'text-green-600' : appt.status === 'cancelled' ? 'text-red-500' : appt.status === 'completed' ? 'text-gray-500' : 'text-yellow-600'}`}>
                      {STATUS_LABEL[appt.status]}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{appt.appointment_date}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{appt.appointment_time}</span>
                  </div>
                  {appt.reason && <p className="text-xs text-gray-400 mt-1 italic">"{appt.reason}"</p>}
                  {appt.doctor_notes && (
                    <p className="text-xs text-teal-700 mt-1.5 bg-gray-50 rounded px-2 py-1">{appt.doctor_notes}</p>
                  )}
                  {appt.status !== 'cancelled' && appt.status !== 'completed' && (
                    <div className="flex gap-3 mt-2">
                      {appt.status === 'pending' && (
                        <button onClick={() => updateStatus(appt.id, 'confirmed')}
                          className="text-xs text-green-600 hover:text-green-800 font-medium">Confirm</button>
                      )}
                      {appt.status === 'confirmed' && (
                        <button onClick={() => updateStatus(appt.id, 'completed')}
                          className="text-xs text-teal-700 hover:text-teal-800 font-medium">Mark complete</button>
                      )}
                      <button onClick={() => { setNotesText(appt.doctor_notes || ''); setNotesModal({ appt }) }}
                        className="text-xs text-gray-500 hover:text-teal-700">
                        {appt.doctor_notes ? 'Edit note' : 'Add note'}
                      </button>
                      <button onClick={() => updateStatus(appt.id, 'cancelled')}
                        className="text-xs text-red-400 hover:text-red-600">Cancel</button>
                    </div>
                  )}
                  {(appt.status === 'confirmed' || appt.status === 'completed') && (
                    <WritePrescriptionInline appointmentId={appt.id} />
                  )}
                  {(appt.status === 'confirmed' || appt.status === 'pending') && (
                    <ChatPanel appointmentId={appt.id} currentUserId={currentUserId} />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ArticlesPanel() {
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    articlesApi.myArticles()
      .then(({ data }) => setArticles(data))
      .catch(() => setArticles([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">{articles.length} article{articles.length !== 1 ? 's' : ''}</p>
        <Button size="sm" variant="outline" asChild>
          <Link to="/articles"><Plus className="h-3.5 w-3.5 mr-1" />Write</Link>
        </Button>
      </div>
      {loading ? (
        <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-14 bg-gray-50 rounded-lg animate-pulse" />)}</div>
      ) : articles.length === 0 ? (
        <div className="text-center py-8">
          <FileText className="h-8 w-8 text-gray-300 mx-auto mb-2" />
          <p className="text-gray-400 text-sm mb-3">No articles yet</p>
          <Button size="sm" variant="outline" asChild><Link to="/articles">Write your first article</Link></Button>
        </div>
      ) : (
        <div className="space-y-2">
          {articles.map(a => (
            <div key={a.id} className="flex items-start justify-between p-3 rounded-lg border bg-white hover:bg-gray-50 transition-colors">
              <div>
                <p className="font-medium text-gray-900 text-sm">{a.title}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                  <span>{a.category}</span>
                  <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{a.views}</span>
                  <span>{new Date(a.created_at).toLocaleDateString()}</span>
                </div>
              </div>
              <span className={`text-xs font-medium ${a.is_published ? 'text-green-600' : 'text-gray-400'}`}>
                {a.is_published ? 'Published' : 'Draft'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Write Prescription (inline in appointment card) ──────────────────────────
function WritePrescriptionInline({ appointmentId }) {
  const [mode, setMode] = useState('idle') // idle | loading | form | view
  const [rx, setRx] = useState(null)
  const [form, setForm] = useState({ diagnosis: '', medications: '', instructions: '', follow_up_date: '' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setMode('loading')
    try {
      const { data } = await prescriptionsApi.getByAppointment(appointmentId)
      setRx(data)
      setForm({ diagnosis: data.diagnosis || '', medications: data.medications || '', instructions: data.instructions || '', follow_up_date: data.follow_up_date || '' })
      setMode('view')
    } catch (err) {
      if (err.response?.status === 404) {
        setMode('form')
      } else {
        setMode('idle')
      }
    }
  }

  const save = async () => {
    setSaving(true)
    try {
      if (rx) {
        const { data } = await prescriptionsApi.update(rx.id, form)
        setRx(data)
      } else {
        const { data } = await prescriptionsApi.create({ appointment_id: appointmentId, ...form })
        setRx(data)
      }
      setMode('view')
    } catch {
      alert('Failed to save prescription.')
    } finally {
      setSaving(false)
    }
  }

  if (mode === 'idle') return (
    <button onClick={load} className="text-xs text-teal-600 hover:text-teal-800 font-medium mt-1">
      + Prescription
    </button>
  )

  if (mode === 'loading') return <p className="text-xs text-gray-400 mt-1">Loading…</p>

  if (mode === 'view' && rx) return (
    <div className="mt-2 bg-teal-50 border border-teal-100 rounded-lg p-3 text-xs space-y-1">
      <div className="flex justify-between items-center">
        <span className="font-semibold text-teal-700">Prescription written</span>
        <button onClick={() => setMode('form')} className="text-teal-600 hover:underline">Edit</button>
      </div>
      {rx.diagnosis && <p className="text-gray-600"><span className="font-medium">Dx:</span> {rx.diagnosis}</p>}
      {rx.medications && <p className="text-gray-600"><span className="font-medium">Rx:</span> {rx.medications}</p>}
    </div>
  )

  return (
    <div className="mt-3 border rounded-xl p-3 space-y-2.5 bg-gray-50">
      <p className="text-xs font-semibold text-gray-700">{rx ? 'Edit Prescription' : 'Write Prescription'}</p>
      <input className="w-full border rounded-md px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
        placeholder="Diagnosis" value={form.diagnosis} onChange={e => setForm({ ...form, diagnosis: e.target.value })} />
      <textarea className="w-full border rounded-md px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400 min-h-[60px]"
        placeholder="Medications (one per line)" value={form.medications} onChange={e => setForm({ ...form, medications: e.target.value })} />
      <textarea className="w-full border rounded-md px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400 min-h-[50px]"
        placeholder="Instructions / dosage" value={form.instructions} onChange={e => setForm({ ...form, instructions: e.target.value })} />
      <div className="flex items-center gap-2">
        <label className="text-xs text-gray-500 shrink-0">Follow-up:</label>
        <input type="date" className="border rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-teal-400"
          value={form.follow_up_date} onChange={e => setForm({ ...form, follow_up_date: e.target.value })} />
      </div>
      <div className="flex gap-2">
        <button onClick={save} disabled={saving}
          className="px-3 py-1 bg-teal-600 text-white rounded-md text-xs font-medium hover:bg-teal-700 disabled:opacity-60">
          {saving ? 'Saving…' : 'Save'}
        </button>
        <button onClick={() => setMode('idle')} className="px-3 py-1 bg-gray-100 text-gray-600 rounded-md text-xs hover:bg-gray-200">
          Cancel
        </button>
      </div>
    </div>
  )
}

// ─── Availability Manager ──────────────────────────────────────────────────────
const ALL_SLOTS = [
  '08:00 AM','08:30 AM','09:00 AM','09:30 AM','10:00 AM','10:30 AM',
  '11:00 AM','11:30 AM','12:00 PM','12:30 PM','02:00 PM','02:30 PM',
  '03:00 PM','03:30 PM','04:00 PM','04:30 PM','05:00 PM','05:30 PM',
  '06:00 PM',
]
const DAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday']

function AvailabilityManager() {
  const [slots, setSlots] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeDay, setActiveDay] = useState('monday')

  useEffect(() => {
    availabilityApi.getMyAvailability()
      .then(({ data }) => setSlots(data.available_slots || {}))
      .catch(() => setSlots({}))
      .finally(() => setLoading(false))
  }, [])

  const toggleSlot = (day, slot) => {
    setSlots(prev => {
      const daySlots = prev[day] || []
      const updated = daySlots.includes(slot)
        ? daySlots.filter(s => s !== slot)
        : [...daySlots, slot].sort()
      return { ...prev, [day]: updated }
    })
    setSaved(false)
  }

  const save = async () => {
    setSaving(true)
    try {
      await availabilityApi.setMyAvailability({ available_slots: slots })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch {
      alert('Failed to save availability.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-400" /></div>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-teal-600" />
          <h3 className="font-medium text-gray-900 text-sm">Weekly Availability</h3>
        </div>
        <button onClick={save} disabled={saving}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${saved ? 'bg-green-100 text-green-700' : 'bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-60'}`}>
          {saving ? 'Saving…' : saved ? 'Saved!' : 'Save'}
        </button>
      </div>
      <p className="text-xs text-gray-400">Select the time slots you're available on each day. Patients will only see open slots.</p>

      {/* Day selector */}
      <div className="flex gap-1.5 flex-wrap">
        {DAYS.map(day => (
          <button key={day} onClick={() => setActiveDay(day)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors capitalize ${
              activeDay === day ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}>
            {day.slice(0,3).charAt(0).toUpperCase() + day.slice(1,3)}
            {(slots[day]?.length || 0) > 0 && (
              <span className="ml-1 bg-white/30 text-current text-[9px] rounded-full px-1">
                {slots[day].length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Slot grid for active day */}
      <div>
        <p className="text-xs text-gray-500 mb-2 capitalize font-medium">{activeDay} slots:</p>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
          {ALL_SLOTS.map(slot => {
            const selected = (slots[activeDay] || []).includes(slot)
            return (
              <button key={slot} onClick={() => toggleSlot(activeDay, slot)}
                className={`py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  selected ? 'bg-teal-600 text-white border-teal-600' : 'text-gray-600 border-gray-200 hover:border-teal-400 hover:text-teal-600'
                }`}>
                {slot}
              </button>
            )
          })}
        </div>
      </div>

      {/* Summary */}
      <div className="border-t pt-3">
        <p className="text-xs text-gray-400 mb-2">Your schedule at a glance:</p>
        <div className="space-y-1">
          {DAYS.map(day => (
            <div key={day} className="flex items-center gap-2 text-xs">
              <span className="capitalize w-20 text-gray-500">{day}</span>
              {(slots[day]?.length || 0) === 0 ? (
                <span className="text-gray-300">—</span>
              ) : (
                <span className="text-teal-700 font-medium">{slots[day].length} slot{slots[day].length !== 1 ? 's' : ''}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function DoctorDashboard() {
  const { user } = useAuth()
  const [pendingCount, setPendingCount] = useState(0)

  useEffect(() => {
    appointmentsApi.myAppointments()
      .then(({ data }) => setPendingCount(data.filter(a => a.status === 'pending').length))
      .catch(() => {})
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">{user?.full_name}</h1>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-0.5">
            {user?.specialization || 'General Medicine'}{user?.hospital ? ` · ${user.hospital}` : ''}
          </p>
        </div>
        <Tabs defaultValue="appointments">
          <TabsList className="mb-4 w-full grid grid-cols-2 sm:grid-cols-4">
            <TabsTrigger value="appointments" className="text-xs">
              Appointments
              {pendingCount > 0 && <span className="ml-1 bg-teal-600 text-white text-[10px] rounded-full px-1">{pendingCount}</span>}
            </TabsTrigger>
            <TabsTrigger value="articles" className="text-xs">Articles</TabsTrigger>
            <TabsTrigger value="availability" className="text-xs">Availability</TabsTrigger>
            <TabsTrigger value="reviews" className="text-xs">Reviews</TabsTrigger>
          </TabsList>
          <TabsContent value="appointments" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-4"><AppointmentManager currentUserId={user?.id} /></CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="articles" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-4"><ArticlesPanel /></CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="availability" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-4"><AvailabilityManager /></CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="reviews" className="m-0">
            <Card className="border shadow-none">
              <CardContent className="p-4"><MyReviews doctorId={user?.id} /></CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
