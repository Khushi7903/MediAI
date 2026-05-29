import { Link } from 'react-router-dom'
import { Activity, Mail, Phone, MapPin, Twitter, Linkedin, Github } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-teal-50 border-t border-teal-100 text-gray-600">
      <div className="max-w-6xl mx-auto px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand */}
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-teal-600">
                <Activity className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-xl text-gray-900 tracking-tight">
                Medi<span className="text-teal-600">Connect</span>
              </span>
            </Link>
            <p className="text-sm text-gray-500 leading-relaxed mb-5">
              AI-powered healthcare platform connecting patients with doctors for better health outcomes.
            </p>
            <div className="flex items-center gap-3">
              <a href="#" className="w-8 h-8 rounded-lg bg-white border border-teal-100 flex items-center justify-center hover:bg-teal-600 hover:border-teal-600 transition-all group">
                <Twitter className="h-3.5 w-3.5 text-gray-400 group-hover:text-white" />
              </a>
              <a href="#" className="w-8 h-8 rounded-lg bg-white border border-teal-100 flex items-center justify-center hover:bg-teal-600 hover:border-teal-600 transition-all group">
                <Linkedin className="h-3.5 w-3.5 text-gray-400 group-hover:text-white" />
              </a>
              <a href="#" className="w-8 h-8 rounded-lg bg-white border border-teal-100 flex items-center justify-center hover:bg-teal-600 hover:border-teal-600 transition-all group">
                <Github className="h-3.5 w-3.5 text-gray-400 group-hover:text-white" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-5 text-sm uppercase tracking-wider">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              {[["/" , "Home"], ["/articles", "Articles"], ["/contact", "Contact"], ["/login", "Login"], ["/signup", "Sign Up"]].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="text-gray-500 hover:text-teal-600 transition-colors flex items-center gap-1.5 group">
                    <span className="w-1 h-1 rounded-full bg-teal-300 group-hover:bg-teal-600 transition-colors" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-5 text-sm uppercase tracking-wider">Services</h3>
            <ul className="space-y-2.5 text-sm text-gray-500">
              {["AI Health Assistant", "Symptom Checker", "Doctor Consultations", "Health Articles", "Medical Records"].map(s => (
                <li key={s} className="flex items-center gap-1.5">
                  <span className="w-1 h-1 rounded-full bg-teal-300" />{s}
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-5 text-sm uppercase tracking-wider">Contact Us</h3>
            <ul className="space-y-3.5 text-sm">
              <li className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-teal-100 border border-teal-200 flex items-center justify-center flex-shrink-0">
                  <Mail className="h-3.5 w-3.5 text-teal-600" />
                </div>
                <span className="text-gray-500">support@mediconnect.health</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-teal-100 border border-teal-200 flex items-center justify-center flex-shrink-0">
                  <Phone className="h-3.5 w-3.5 text-teal-600" />
                </div>
                <span className="text-gray-500">+1 (800) 123-4567</span>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg bg-teal-100 border border-teal-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin className="h-3.5 w-3.5 text-teal-600" />
                </div>
                <span className="text-gray-500">123 Health Street, Medical City, HC 45678</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-teal-100 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-400">&copy; {new Date().getFullYear()} MediConnect. All rights reserved.</p>
          <p className="text-xs text-gray-400 text-center">
            For informational purposes only. Always consult a qualified healthcare professional.
          </p>
        </div>
      </div>
    </footer>
  )
}
