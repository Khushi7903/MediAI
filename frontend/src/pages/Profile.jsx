import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { usersApi } from '@/services/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { User, Stethoscope, CheckCircle, Edit3, Save, X } from 'lucide-react'

export default function Profile() {
  const { user, refreshUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    usersApi.getMe().then(({ data }) => {
      setProfile(data)
      setForm(data)
    })
  }, [])

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await usersApi.updateMe(form)
      await refreshUser()
      const { data } = await usersApi.getMe()
      setProfile(data)
      setEditing(false)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setLoading(false)
    }
  }

  if (!profile) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600" />
    </div>
  )

  const initials = profile.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="container mx-auto px-4 py-10 max-w-3xl">
      {saved && (
        <div className="mb-4 flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          <CheckCircle className="h-4 w-4" /> Profile updated successfully!
        </div>
      )}

      {/* Header card */}
      <Card className="mb-6 shadow-sm">
        <CardContent className="p-6 flex items-center gap-6">
          <Avatar className="h-20 w-20 border-4 border-blue-100">
            <AvatarFallback className="bg-teal-600 text-white text-2xl font-bold">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <h2 className="text-2xl font-bold text-gray-900">{profile.full_name}</h2>
            <p className="text-gray-500">@{profile.username}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant={profile.role === 'doctor' ? 'info' : 'success'} className="capitalize">
                {profile.role === 'doctor' ? <Stethoscope className="h-3 w-3 mr-1" /> : <User className="h-3 w-3 mr-1" />}
                {profile.role}
              </Badge>
              {profile.is_verified && <Badge variant="success"><CheckCircle className="h-3 w-3 mr-1" />Verified</Badge>}
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => setEditing(!editing)} className="gap-2">
            {editing ? <><X className="h-4 w-4" /> Cancel</> : <><Edit3 className="h-4 w-4" /> Edit Profile</>}
          </Button>
        </CardContent>
      </Card>

      <form onSubmit={save}>
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Personal Information</CardTitle>
            <CardDescription>Your account details and health profile</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Full Name" name="full_name" value={form.full_name} editing={editing} onChange={handle} />
              <Field label="Email" name="email" value={form.email} editing={false} onChange={handle} type="email" />
              <Field label="Username" name="username" value={form.username} editing={false} onChange={handle} />
              <Field label="Phone" name="phone" value={form.phone || ''} editing={editing} onChange={handle} placeholder="+1 234 567 8900" />
            </div>

            <div className="space-y-1.5">
              <Label>Bio</Label>
              {editing
                ? <Textarea name="bio" value={form.bio || ''} onChange={handle} placeholder="Tell us about yourself…" rows={3} />
                : <p className="text-sm text-teal-700 bg-gray-50 rounded-md p-3 min-h-[60px]">{profile.bio || <span className="text-gray-400 italic">No bio added</span>}</p>
              }
            </div>

            <Separator />

            {profile.role === 'doctor' ? (
              <>
                <h3 className="font-semibold text-teal-700 flex items-center gap-2"><Stethoscope className="h-4 w-4" />Doctor Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Specialization" name="specialization" value={form.specialization || ''} editing={editing} onChange={handle} />
                  <Field label="Hospital / Clinic" name="hospital" value={form.hospital || ''} editing={editing} onChange={handle} />
                  <Field label="License Number" name="license_number" value={form.license_number || ''} editing={false} onChange={handle} />
                  <Field label="Years of Experience" name="years_of_experience" value={form.years_of_experience || ''} editing={editing} onChange={handle} type="number" />
                </div>
              </>
            ) : (
              <>
                <h3 className="font-semibold text-blue-700 flex items-center gap-2"><User className="h-4 w-4" />Health Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Date of Birth" name="date_of_birth" value={form.date_of_birth || ''} editing={editing} onChange={handle} type="date" />
                  <Field label="Blood Group" name="blood_group" value={form.blood_group || ''} editing={editing} onChange={handle} />
                  <Field label="Allergies" name="allergies" value={form.allergies || ''} editing={editing} onChange={handle} />
                  <Field label="Emergency Contact" name="emergency_contact" value={form.emergency_contact || ''} editing={editing} onChange={handle} />
                </div>
                <div className="space-y-1.5">
                  <Label>Medical History</Label>
                  {editing
                    ? <Textarea name="medical_history" value={form.medical_history || ''} onChange={handle} placeholder="Any relevant medical history…" rows={3} />
                    : <p className="text-sm text-teal-700 bg-gray-50 rounded-md p-3 min-h-[60px]">{profile.medical_history || <span className="text-gray-400 italic">None recorded</span>}</p>
                  }
                </div>
              </>
            )}

            {editing && (
              <Button type="submit" className="w-full bg-teal-600 hover:bg-blue-700 gap-2" disabled={loading}>
                <Save className="h-4 w-4" /> {loading ? 'Saving…' : 'Save Changes'}
              </Button>
            )}
          </CardContent>
        </Card>
      </form>
    </div>
  )
}

function Field({ label, name, value, editing, onChange, type = 'text', placeholder }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      {editing
        ? <Input id={name} name={name} type={type} value={value} onChange={onChange} placeholder={placeholder} />
        : <p className="text-sm text-teal-700 bg-gray-50 rounded-md px-3 py-2 min-h-[2.5rem] flex items-center">{value || <span className="text-gray-400 italic">Not set</span>}</p>
      }
    </div>
  )
}
