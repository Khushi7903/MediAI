import { useState } from 'react'
import axios from 'axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Mail, Phone, MapPin, Clock, Send, CheckCircle, HeartPulse } from 'lucide-react'

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [submitted, setSubmitted] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
      const res = await axios.post(`${API_BASE}/api/contact`, form)
      setEmailSent(res.data.email_sent ?? false)
      setSubmitted(true)
    } catch (err) {
      setError('Failed to send message. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const contactInfo = [
    { icon: Mail, label: 'Email', value: 'support@healthai.com', color: 'text-teal-700' },
    { icon: Phone, label: 'Phone', value: '+1 (800) 123-4567', color: 'text-green-600' },
    { icon: MapPin, label: 'Address', value: '123 Health Street, Medical City, HC 45678', color: 'text-purple-600' },
    { icon: Clock, label: 'Support Hours', value: 'Mon–Fri: 9 AM – 6 PM EST', color: 'text-orange-600' },
  ]

  return (
    <div className="container mx-auto px-4 py-12 max-w-5xl">
      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-600 mb-4">
          <HeartPulse className="h-7 w-7 text-white" />
        </div>
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Contact Us</h1>
        <p className="text-gray-500 mt-3 max-w-lg mx-auto">Have questions or need support? Our team is ready to help you with anything related to your health journey.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Contact form */}
        <Card className="shadow-lg border-0">
          <CardHeader>
            <CardTitle>Send a Message</CardTitle>
          </CardHeader>
          <CardContent>
            {submitted ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle className="h-16 w-16 text-green-500 mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Message Sent!</h3>
                {emailSent ? (
                  <p className="text-gray-500 mb-1">A confirmation email has been sent to <span className="font-medium text-teal-700">{form.email}</span>.</p>
                ) : (
                  <p className="text-gray-500 mb-1">We received your message.</p>
                )}
                <p className="text-gray-400 text-sm mb-6">We'll get back to you within 24 hours.</p>
                <Button variant="outline" onClick={() => { setSubmitted(false); setEmailSent(false); setForm({ name: '', email: '', subject: '', message: '' }) }}>
                  Send Another Message
                </Button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Full Name *</Label>
                    <Input id="name" name="name" placeholder="John Doe" value={form.name} onChange={handle} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email *</Label>
                    <Input id="email" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={handle} required />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="subject">Subject *</Label>
                  <Input id="subject" name="subject" placeholder="How can we help?" value={form.subject} onChange={handle} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="message">Message *</Label>
                  <Textarea id="message" name="message" placeholder="Describe your question or concern in detail…" value={form.message} onChange={handle} required rows={5} />
                </div>
                {error && <p className="text-sm text-red-500">{error}</p>}
                <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700 gap-2" disabled={loading}>
                  <Send className="h-4 w-4" /> {loading ? 'Sending…' : 'Send Message'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Contact info + emergency */}
        <div className="space-y-6">
          <Card className="shadow-sm border-0">
            <CardContent className="p-6 space-y-4">
              <h3 className="font-semibold text-gray-900 text-lg">Get in Touch</h3>
              {contactInfo.map(({ icon: Icon, label, value, color }) => (
                <div key={label} className="flex items-start gap-4">
                  <div className={`${color} mt-0.5`}><Icon className="h-5 w-5" /></div>
                  <div>
                    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
                    <p className="text-sm text-teal-700">{value}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-0 bg-red-50 shadow-sm">
            <CardContent className="p-6">
              <h3 className="font-semibold text-red-700 mb-2 flex items-center gap-2">🚨 Medical Emergency</h3>
              <p className="text-sm text-red-600 mb-3">For life-threatening emergencies, do not use this form.</p>
              <div className="space-y-1 text-sm text-red-700">
                <p><strong>Emergency:</strong> Call 911 (US) or your local emergency number</p>
                <p><strong>Poison Control:</strong> 1-800-222-1222</p>
                <p><strong>Crisis Hotline:</strong> 988 (Suicide & Crisis Lifeline)</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 bg-gray-50 shadow-sm">
            <CardContent className="p-6">
              <h3 className="font-semibold text-blue-700 mb-2">Frequently Asked Questions</h3>
              <div className="space-y-3 text-sm">
                {[
                  ['Is HealthAI a substitute for a doctor?', 'No. HealthAI provides information only. Always consult a qualified healthcare professional.'],
                  ['How is my data protected?', 'We use enterprise-grade encryption and never share your data without consent.'],
                  ['Can doctors join for free?', 'Yes! Doctors can register and publish articles at no cost.'],
                ].map(([q, a]) => (
                  <div key={q}>
                    <p className="font-medium text-gray-800">{q}</p>
                    <p className="text-gray-500">{a}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
