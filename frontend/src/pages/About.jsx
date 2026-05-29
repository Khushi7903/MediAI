import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Activity, Brain, Stethoscope, ShieldCheck, Heart,
  Users, Target, Lightbulb, ArrowRight,
} from 'lucide-react'

const values = [
  {
    icon: Heart,
    title: 'Patient First',
    desc: 'Every feature we build starts with a single question — does this make the patient\'s experience better, safer, and more informed?',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy & Security',
    desc: 'Your health data is yours. We follow HIPAA-compliant standards and never sell or share personal information.',
  },
  {
    icon: Lightbulb,
    title: 'Intelligent Care',
    desc: 'We combine the precision of AI with the compassion of real doctors to deliver insights that are both smart and human.',
  },
  {
    icon: Users,
    title: 'Inclusive Access',
    desc: 'Quality healthcare should not be a privilege. MediConnect is designed to be accessible to everyone, everywhere.',
  },
]

const team = [
  { name: 'Dr. Aanya Sharma', role: 'Chief Medical Officer', initials: 'AS', bg: 'bg-teal-100', text: 'text-teal-700' },
  { name: 'Rohan Mehta',      role: 'Head of AI & Engineering', initials: 'RM', bg: 'bg-cyan-100',  text: 'text-cyan-700' },
  { name: 'Priya Nair',       role: 'Product & Design Lead',    initials: 'PN', bg: 'bg-emerald-100', text: 'text-emerald-700' },
  { name: 'Dr. Arjun Gupta',  role: 'Clinical Advisor',         initials: 'AG', bg: 'bg-teal-100', text: 'text-teal-700' },
]

const milestones = [
  { year: '2023', event: 'MediConnect founded with a mission to democratise healthcare access.' },
  { year: '2024', event: 'Launched AI Symptom Checker and partnered with 50+ verified doctors.' },
  { year: '2025', event: 'Crossed 5,000 patients and introduced real-time doctor consultations.' },
  { year: '2026', event: 'Integrated Google Meet consultations, Razorpay payments, and smart health articles.' },
]

export default function About() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">

      {/* Hero */}
      <section className="bg-gradient-to-br from-teal-50 via-white to-cyan-50 border-b py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-600 mb-6">
            <Activity className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight mb-5">
            Healthcare, reimagined<br />
            <span className="text-teal-600">with intelligence.</span>
          </h1>
          <p className="text-gray-500 text-lg leading-relaxed max-w-2xl mx-auto">
            MediConnect is an AI-powered healthcare platform that bridges the gap between patients and
            doctors — delivering personalised insights, seamless appointments, and trusted medical knowledge,
            all in one place.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-3">Our Mission</p>
            <h2 className="text-3xl font-bold text-gray-900 mb-5">Making quality healthcare accessible to all</h2>
            <p className="text-gray-500 text-sm leading-relaxed mb-4">
              We believe that navigating your health should not be confusing, expensive, or overwhelming.
              MediConnect was built to put the right information and the right doctors within reach of every person —
              regardless of location or circumstance.
            </p>
            <p className="text-gray-500 text-sm leading-relaxed">
              Our platform combines cutting-edge AI with a curated network of verified medical professionals,
              so you always get answers you can trust.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Brain, label: 'AI Health Assistant', color: 'bg-teal-50 text-teal-600' },
              { icon: Stethoscope, label: 'Verified Doctors', color: 'bg-cyan-50 text-cyan-600' },
              { icon: Target, label: 'Accurate Insights', color: 'bg-emerald-50 text-emerald-600' },
              { icon: ShieldCheck, label: 'Secure & Private', color: 'bg-teal-50 text-teal-600' },
            ].map(({ icon: Icon, label, color }) => (
              <div key={label} className="rounded-2xl border border-gray-100 p-5 flex flex-col items-center text-center gap-3 hover:shadow-sm transition-shadow">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-gray-800">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-20 px-4 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-2">What drives us</p>
            <h2 className="text-3xl font-bold text-gray-900">Our core values</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {values.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white rounded-2xl p-6 border border-gray-100 hover:shadow-md transition-shadow">
                <div className="w-11 h-11 rounded-xl bg-teal-100 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5 text-teal-600" />
                </div>
                <h3 className="font-semibold text-gray-900 text-base mb-2">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-2">Our journey</p>
            <h2 className="text-3xl font-bold text-gray-900">How we got here</h2>
          </div>
          <div className="relative border-l-2 border-teal-100 pl-8 space-y-10">
            {milestones.map(({ year, event }) => (
              <div key={year} className="relative">
                <div className="absolute -left-[2.6rem] top-1 w-4 h-4 rounded-full bg-teal-600 border-4 border-white shadow" />
                <p className="text-xs font-bold text-teal-600 mb-1">{year}</p>
                <p className="text-gray-700 text-sm leading-relaxed">{event}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-20 px-4 bg-teal-50 border-y border-teal-100">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold text-teal-600 uppercase tracking-widest mb-2">The people behind it</p>
            <h2 className="text-3xl font-bold text-gray-900">Meet our team</h2>
            <p className="text-gray-500 mt-3 text-sm max-w-lg mx-auto">
              A multidisciplinary team of doctors, engineers, and designers passionate about transforming healthcare.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {team.map(({ name, role, initials, bg, text }) => (
              <div key={name} className="bg-white rounded-2xl p-5 text-center border border-teal-100 hover:shadow-md transition-shadow">
                <div className={`w-14 h-14 rounded-2xl ${bg} flex items-center justify-center mx-auto mb-3`}>
                  <span className={`text-lg font-bold ${text}`}>{initials}</span>
                </div>
                <p className="font-semibold text-gray-900 text-sm">{name}</p>
                <p className="text-xs text-gray-500 mt-1">{role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Ready to take charge of your health?</h2>
          <p className="text-gray-500 text-sm mb-8 leading-relaxed">
            Join MediConnect today and experience healthcare that is intelligent, personal, and always available.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" className="font-semibold" asChild>
              <Link to="/signup">Get started free <ArrowRight className="ml-1.5 h-4 w-4" /></Link>
            </Button>
            <Button size="lg" variant="outline" className="border-teal-200 text-teal-700 hover:bg-teal-50" asChild>
              <Link to="/contact">Contact us</Link>
            </Button>
          </div>
        </div>
      </section>

    </div>
  )
}
