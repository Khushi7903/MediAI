import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useGoogleLogin } from '@react-oauth/google'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Activity, Stethoscope, User, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const SPECIALIZATIONS = [
  'General Medicine', 'Cardiology', 'Dermatology', 'Neurology',
  'Orthopedics', 'Pediatrics', 'Psychiatry', 'Radiology', 'Surgery', 'Other',
]

export default function Signup() {
  const { signup, googleLogin } = useAuth()
  const navigate = useNavigate()
  const [role, setRole] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [gLoading, setGLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    email: '', username: '', full_name: '', password: '', phone: '',
    // doctor
    specialization: '', license_number: '', hospital: '', years_of_experience: '',
    // patient
    date_of_birth: '', blood_group: '',
  })

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!role) { setError('Please select whether you are a Patient or a Doctor.'); return }
    setError('')
    setLoading(true)
    try {
      const payload = {
        email: form.email, username: form.username, full_name: form.full_name,
        password: form.password, role, phone: form.phone || undefined,
        ...(role === 'doctor' ? {
          specialization: form.specialization || undefined,
          license_number: form.license_number || undefined,
          hospital: form.hospital || undefined,
          years_of_experience: form.years_of_experience ? Number(form.years_of_experience) : undefined,
        } : {
          date_of_birth: form.date_of_birth || undefined,
          blood_group: form.blood_group || undefined,
        }),
      }
      const data = await signup(payload)
      navigate(data.role === 'doctor' ? '/dashboard/doctor' : '/dashboard/patient')
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSuccess = async (tokenResponse) => {
    setGLoading(true)
    setError('')
    try {
      const data = await googleLogin(tokenResponse.access_token)
      navigate(data.role === 'doctor' ? '/dashboard/doctor' : '/dashboard/patient')
    } catch (err) {
      setError(err.response?.data?.detail || 'Google sign-up failed. Please try again.')
    } finally {
      setGLoading(false)
    }
  }

  const googleSignUp = useGoogleLogin({
    onSuccess: handleGoogleSuccess,
    onError: () => setError('Google sign-up was cancelled or failed.'),
  })

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-teal-50 via-white to-cyan-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 p-4 py-10">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-600 mb-4 shadow-md">
            <Activity className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Create your account</h1>
          <p className="text-gray-500 text-sm mt-1">Join MediConnect Portal today</p>
        </div>

        {/* Role selector */}
        <div className="mb-6">
          <p className="text-sm font-semibold text-gray-700 mb-3 text-center">I am joining as…</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { value: 'patient', label: 'Patient', desc: 'I want to manage my health', Icon: User },
              { value: 'doctor', label: 'Doctor', desc: 'I am a healthcare professional', Icon: Stethoscope },
            ].map(({ value, label, desc, Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setRole(value)}
                className={cn(
                  'flex flex-col items-center gap-2 p-5 rounded-xl border-2 transition-all',
                  role === value
                    ? 'border-teal-600 bg-blue-50 shadow-md'
                    : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-gradient-to-br from-teal-50 via-white to-cyan-50'
                )}
              >
                <div className={cn('p-3 rounded-full', role === value ? 'bg-blue-600' : 'bg-gray-100')}>
                  <Icon className={cn('h-6 w-6', role === value ? 'text-white' : 'text-gray-500')} />
                </div>
                <span className="font-semibold text-gray-900">{label}</span>
                <span className="text-xs text-gray-500 text-center">{desc}</span>
                {role === value && <CheckCircle2 className="h-4 w-4 text-blue-600" />}
              </button>
            ))}
          </div>
        </div>

        <Card className="shadow-xl border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-xl">Account Details</CardTitle>
            <CardDescription>Fill in your information to get started</CardDescription>
          </CardHeader>

          <form onSubmit={submit}>
            <CardContent className="space-y-4">
              {error && (
                <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Full Name *</Label>
                  <Input id="full_name" name="full_name" placeholder="John Doe" value={form.full_name} onChange={handle} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="username">Username *</Label>
                  <Input id="username" name="username" placeholder="johndoe" value={form.username} onChange={handle} required />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address *</Label>
                <Input id="email" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={handle} required />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password *</Label>
                <div className="relative">
                  <Input
                    id="password" name="password"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Min. 8 characters"
                    value={form.password} onChange={handle} required minLength={8}
                  />
                  <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" onClick={() => setShowPass(!showPass)}>
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone Number</Label>
                <Input id="phone" name="phone" type="tel" placeholder="+1 234 567 8900" value={form.phone} onChange={handle} />
              </div>

              {/* Doctor-specific */}
              {role === 'doctor' && (
                <div className="space-y-4 pt-2 border-t">
                  <p className="text-sm font-semibold text-teal-700 flex items-center gap-2"><Stethoscope className="h-4 w-4" /> Doctor Details</p>
                  <div className="space-y-1.5">
                    <Label htmlFor="specialization">Specialization</Label>
                    <select
                      id="specialization" name="specialization"
                      value={form.specialization} onChange={handle}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="">Select specialization</option>
                      {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="license_number">License Number</Label>
                      <Input id="license_number" name="license_number" placeholder="MD-12345" value={form.license_number} onChange={handle} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="years_of_experience">Years of Experience</Label>
                      <Input id="years_of_experience" name="years_of_experience" type="number" min="0" max="60" placeholder="5" value={form.years_of_experience} onChange={handle} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="hospital">Hospital / Clinic</Label>
                    <Input id="hospital" name="hospital" placeholder="City Medical Center" value={form.hospital} onChange={handle} />
                  </div>
                </div>
              )}

              {/* Patient-specific */}
              {role === 'patient' && (
                <div className="space-y-4 pt-2 border-t">
                  <p className="text-sm font-semibold text-blue-700 flex items-center gap-2"><User className="h-4 w-4" /> Patient Details</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="date_of_birth">Date of Birth</Label>
                      <Input id="date_of_birth" name="date_of_birth" type="date" value={form.date_of_birth} onChange={handle} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="blood_group">Blood Group</Label>
                      <select
                        id="blood_group" name="blood_group"
                        value={form.blood_group} onChange={handle}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <option value="">Select</option>
                        {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>

            <CardFooter className="flex flex-col gap-3">
              <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700" disabled={loading || !role}>
                {loading ? 'Creating account…' : 'Create Account'}
              </Button>

              <div className="relative w-full">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-gray-400">or sign up with</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => googleSignUp()}
                disabled={gLoading}
                className="w-full flex items-center justify-center gap-3 rounded-md border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors disabled:opacity-60"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                {gLoading ? 'Please wait…' : 'Continue with Google'}
              </button>

              <p className="text-xs text-gray-400 text-center">Google sign-up creates a patient account.</p>
              <p className="text-sm text-gray-500 text-center">
                Already have an account?{' '}
                <Link to="/login" className="text-teal-700 font-medium hover:underline">Log in</Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  )
}
