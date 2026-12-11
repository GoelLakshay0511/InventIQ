import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import BrandLogo from '../components/shared/BrandLogo';
import {
  AnimatedNumber,
  HeroKineticSelection,
  HeroLiveTicker,
  ScrollReveal,
  SpotlightCard,
} from '../components/shared/MotionEffects';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clock,
  Menu,
  MessageCircle,
  ScanText,
  ShieldCheck,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import {
  AvatarPortrait,
  DonutRing,
  FeaturePreviewPanel,
  FooterWatermark,
  HeroDashboardMockup,
  SparklePill,
} from '../components/landing/LandingVisuals';
import {
  CHAT_FAQS,
  CORE_MODULES,
  ECOSYSTEM_ROW_1,
  ECOSYSTEM_ROW_2,
  FOOTER_COLUMNS,
  MAIN_FEATURE_TABS,
  NAV_LINKS,
  STORY_SLIDES,
} from '../components/landing/landingData';

const MODULE_ICONS = {
  Zap,
  Truck,
  ShieldCheck,
  ScanText,
  MessageCircle,
  Clock,
};

export default function LandingPage() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const isLoggedIn = Boolean(accessToken);
  const userDisplayName = user?.name || user?.storeName || 'Account';
  const userInitials = userDisplayName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFeatureIdx, setActiveFeatureIdx] = useState(0);
  const [activeStoryIdx, setActiveStoryIdx] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    storeName: '',
    phone: '',
    message: '',
  });
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [agreedPolicy, setAgreedPolicy] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    let rafId = null;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        const doc = document.documentElement;
        const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
        setScrollProgress(Math.min(100, Math.round((window.scrollY / maxScroll) * 100)));
        rafId = null;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollToSection = (href) => {
    setMobileMenuOpen(false);
    const id = href.replace('#', '');
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleContactChange = (e) => {
    const { name, value } = e.target;
    setContactForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      toast.error('Please fill in your name, email, and message.');
      return;
    }
    toast.success('Thanks for reaching out! Our team has received your inquiry.');
    setContactForm({ name: '', email: '', storeName: '', phone: '', message: '' });
  };

  const handleFooterSubscribe = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) {
      toast.error('Please enter a valid email address.');
      return;
    }
    if (!agreedPolicy) {
      toast.error('Please agree to the Privacy Policy before subscribing.');
      return;
    }
    toast.success('Subscribed! Weekly store workflow tips will arrive in your inbox.');
    setNewsletterEmail('');
    setAgreedPolicy(false);
  };

  const activeFeature = MAIN_FEATURE_TABS[activeFeatureIdx];
  const activeStory = STORY_SLIDES[activeStoryIdx];

  const cycleStory = (dir) => {
    setActiveStoryIdx((prev) => (prev + dir + STORY_SLIDES.length) % STORY_SLIDES.length);
  };

  return (
    <div className="bg-white text-[#041C3A] antialiased overflow-x-clip">
      {/* ══════════════════════════════════════════════════════════════════════
          MOBILE APP WELCOME SCREEN (< md): Single-Page, Zero-Scroll Experience
          Designed strictly in Electric Blue + Midnight Navy + Crisp White UI
         ══════════════════════════════════════════════════════════════════════ */}
      <section
        aria-label="InventIQ Mobile Welcome"
        className="md:hidden relative h-[100dvh] min-h-[100dvh] max-h-[100dvh] overflow-hidden max-[580px]:overflow-y-auto flex flex-col justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-b from-[#EBF4FF] via-[#F5F7FA] to-white"
      >
        {/* Subtle ambient radial glow & dot-matrix corners matching AuthSplitLayout */}
        <div
          aria-hidden="true"
          className="iq-glow-breath pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[360px] h-[220px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(0,122,255,0.22) 0%, rgba(23,138,254,0.08) 55%, transparent 75%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-36 h-36 opacity-40"
          style={{
            backgroundImage: 'radial-gradient(#CBD5E1 1.4px, transparent 1.4px)',
            backgroundSize: '14px 14px',
            maskImage: 'radial-gradient(circle at top right, black 25%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(circle at top right, black 25%, transparent 75%)',
          }}
        />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center justify-between gap-2 fade-up fade-up-d0">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={38} className="shadow-sm" />
            <div>
              <span className="font-heading text-lg font-extrabold text-[#041C3A] tracking-tight block leading-none">
                InventIQ
              </span>
              <span className="text-[10.5px] font-semibold text-[#007AFF] block mt-0.5">
                Kirana Inventory Co-Pilot
              </span>
            </div>
          </div>

          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/90 border border-[#93C5FD] text-[10px] font-bold text-[#041C3A] shadow-2xs shrink-0">
            Smart POS
          </span>
        </div>

        {/* Center Hero Kinetic Headline + Live Mini Dashboard Card */}
        <div className="relative z-10 flex-1 flex flex-col justify-center items-center text-center my-auto py-2 space-y-3">
          <h1 className="font-heading text-[25px] sm:text-3xl font-extrabold text-[#041C3A] tracking-tight leading-[1.2] fade-up fade-up-d1">
            Smarter Kirana
            <br />
            Inventory <HeroKineticSelection className="text-[22px] mt-0.5" />
          </h1>

          <div className="fade-up fade-up-d2 max-w-full">
            <HeroLiveTicker className="max-w-[330px]" />
          </div>

          {/* Compact Zero-Scroll Mini Store Preview Card */}
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-100 shadow-[0_14px_34px_rgba(2,29,58,0.08)] p-3.5 text-left space-y-2.5 fade-up fade-up-d3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#041C3A]">Store Overview</span>
              <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                FEFO + WMA Active
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[#F5F7FA] border border-slate-100 p-2">
                <p className="text-[9.5px] text-slate-500">Monthly Sales</p>
                <p className="text-xs font-extrabold text-[#041C3A] mt-0.5">
                  <AnimatedNumber value={91233} prefix="₹" duration={900} />
                </p>
              </div>
              <div className="rounded-xl bg-[#FEE2E2]/55 border border-red-100 p-2">
                <p className="text-[9.5px] text-slate-500">Stockout Risk</p>
                <p className="text-xs font-extrabold text-[#B91C1C] mt-0.5">
                  <AnimatedNumber value={4} suffix=" SKUs" duration={750} />
                </p>
              </div>
              <div className="rounded-xl bg-[#EEF5FF] border border-[#DBEAFE] p-2">
                <p className="text-[9.5px] text-slate-500">Lead Time</p>
                <p className="text-xs font-extrabold text-[#007AFF] mt-0.5">
                  <AnimatedNumber value={2.2} decimals={1} suffix=" Days" duration={800} />
                </p>
              </div>
            </div>

            {/* Smooth Drawing Electric Blue Area Sparkline */}
            <div className="rounded-xl bg-[#F8FAFC] border border-slate-100 px-2.5 pt-2 pb-1">
              <svg viewBox="0 0 320 58" className="w-full h-12" aria-hidden="true">
                <defs>
                  <linearGradient id="mobWelcomeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#007AFF" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#007AFF" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <path
                  d="M4 46 C42 40, 68 20, 108 32 C148 44, 178 14, 222 22 C260 28, 286 10, 316 14 L316 54 L4 54 Z"
                  fill="url(#mobWelcomeFill)"
                  className="iq-fade-area"
                />
                <path
                  d="M4 46 C42 40, 68 20, 108 32 C148 44, 178 14, 222 22 C260 28, 286 10, 316 14"
                  fill="none"
                  stroke="#007AFF"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="iq-draw-line"
                />
                <circle cx="222" cy="22" r="5" fill="#007AFF" fillOpacity="0.2" className="animate-pulse" />
                <circle cx="222" cy="22" r="3" fill="#007AFF" stroke="#FFFFFF" strokeWidth="1.5" />
              </svg>
            </div>
          </div>
        </div>

        {/* Bottom Docked Auth Action Area */}
        <div className="relative z-10 w-full max-w-sm mx-auto space-y-2 fade-up fade-up-d4">
          {isLoggedIn ? (
            <>
              <div className="flex items-center justify-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-[#041C3A] mx-auto w-fit">
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#021D3A] to-[#007AFF] text-white text-[9px] font-bold flex items-center justify-center">
                  {userInitials || 'IQ'}
                </span>
                <span className="truncate max-w-[180px]">{userDisplayName}</span>
              </div>
              <Link
                to="/dashboard"
                className="iq-shimmer-cta flex items-center justify-center gap-2 w-full min-h-[48px] rounded-xl bg-[#007AFF] hover:bg-[#0062CC] text-white text-sm font-bold shadow-md shadow-blue-500/25 transition"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/sales/quick-tap"
                className="flex items-center justify-center w-full min-h-[44px] rounded-xl bg-white border border-slate-200 text-[#041C3A] text-sm font-bold"
              >
                Open Quick-Tap Sales
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/register"
                className="iq-shimmer-cta flex items-center justify-center gap-2 w-full min-h-[48px] rounded-xl bg-[#007AFF] hover:bg-[#0062CC] text-white text-sm font-bold shadow-md shadow-blue-500/25 transition"
              >
                <span>Create Free Store Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="flex items-center justify-center w-full min-h-[44px] rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#041C3A] text-sm font-bold shadow-2xs transition"
              >
                Login to Store
              </Link>
              <div className="flex items-center justify-center gap-4 pt-1 text-[11px] font-medium text-slate-500">
                <Link to="/guide" className="hover:text-[#007AFF]">User Guide</Link>
                <span>·</span>
                <Link to="/faq" className="hover:text-[#007AFF]">FAQs</Link>
                <span>·</span>
                <Link to="/help" className="hover:text-[#007AFF]">Help</Link>
              </div>
            </>
          )}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════════
          DESKTOP & TABLET FULL SAAS LANDING PAGE (md+)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block min-h-screen bg-white">
      {/* ── SECTION 1: STICKY TOP NAVBAR (#FFFFFF) + SCROLL PROGRESS LINE ─ */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#home" className="flex items-center gap-2.5 shrink-0 group">
            <BrandLogo size={34} className="transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3" />
            <span className="font-heading text-lg font-extrabold text-[#041C3A] tracking-tight">
              InventIQ
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => scrollToSection(link.href)}
                className="text-sm font-medium text-[#4B5563] hover:text-[#041C3A] transition cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {isLoggedIn ? (
              <>
                <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-[#F8FAFC] pl-1.5 pr-3 py-1">
                  <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#021D3A] to-[#007AFF] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0">
                    {userInitials || 'IQ'}
                  </span>
                  <span className="text-xs font-bold text-[#041C3A] max-w-[130px] truncate">
                    {userDisplayName}
                  </span>
                </div>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 bg-[#007AFF] hover:bg-[#0062CC] text-white text-sm font-semibold px-4 py-2 rounded-md transition shadow-xs"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-semibold text-[#4B5563] hover:text-[#041C3A] transition"
                >
                  Login
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToSection('#contact')}
                  className="bg-[#041C3A] hover:bg-[#021D3A] text-white text-sm font-semibold px-4 py-2 rounded-md transition cursor-pointer shadow-xs"
                >
                  Contact Now
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-md border border-slate-200 text-[#041C3A] cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

          {/* Mobile Menu Drawer + Live Reading Progress Bar */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-slate-100 px-4 py-4 space-y-2 shadow-lg">
            {NAV_LINKS.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => scrollToSection(link.href)}
                className="block w-full text-left px-3 py-2 rounded-md text-sm font-semibold text-[#041C3A] hover:bg-slate-50 cursor-pointer"
              >
                {link.label}
              </button>
            ))}
            <div className="pt-3 border-t border-slate-100">
              {isLoggedIn ? (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#EEF5FF] border border-[#DBEAFE]">
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#021D3A] to-[#007AFF] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      {userInitials || 'IQ'}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#041C3A] truncate">{userDisplayName}</p>
                      {user?.storeName && (
                        <p className="text-[11px] text-slate-500 truncate">{user.storeName}</p>
                      )}
                    </div>
                  </div>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-md bg-[#007AFF] text-white text-sm font-semibold"
                  >
                    <span>Go to Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2.5 rounded-md border border-slate-200 text-sm font-semibold text-[#041C3A]"
                  >
                    Login
                  </Link>
                  <button
                    type="button"
                    onClick={() => scrollToSection('#contact')}
                    className="py-2.5 rounded-md bg-[#041C3A] text-white text-sm font-semibold cursor-pointer"
                  >
                    Contact Now
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
        {/* Dynamic Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="h-[2.5px] bg-gradient-to-r from-[#007AFF] via-[#38BDF8] to-[#021D3A] transition-[width] duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </header>

      {/* ── SECTION 2: HERO WITH ELECTRIC BLUE HORIZON GLOW & DASHBOARD ─── */}
      <section id="home" className="relative bg-white pt-10 lg:pt-14 pb-16 overflow-hidden">
        {/* Breathing #178AFE vertical-striped horizon glow behind mockup */}
        <div
          aria-hidden="true"
          className="iq-glow-breath pointer-events-none absolute inset-x-0 top-[290px] h-[440px]"
          style={{
            backgroundImage: [
              'radial-gradient(ellipse 80% 72% at 50% 55%, rgba(23, 138, 254, 0.42) 0%, rgba(0, 122, 255, 0.22) 45%, rgba(255,255,255,0) 76%)',
              'repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 42px)',
            ].join(', '),
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Top Social Proof Pill */}
          <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-full pl-2 pr-4 py-1 shadow-2xs fade-up fade-up-d0">
            <div className="flex items-center -space-x-2">
              {['m1', 'm2', 'm3'].map((v) => (
                <AvatarPortrait key={v} variant={v} className="w-6 h-6 rounded-full ring-2 ring-white" />
              ))}
            </div>
            <span className="text-xs font-semibold text-[#4B5563]">
              Built for Neighborhood Kirana Stores
            </span>
          </div>

          {/* Signature Hero H1 with Kinetic Word Morph & Animated Selection Frame */}
          <h1 className="mt-6 font-heading text-5xl md:text-6xl font-bold text-[#041C3A] tracking-tight leading-[1.14] max-w-4xl mx-auto fade-up fade-up-d1">
            All-in-One Kirana Sales, Reorder
            <br /> &amp; Inventory <HeroKineticSelection />
          </h1>

          {/* 2-line Subtitle + Dynamic Live Telemetry Ticker */}
          <p className="mt-5 text-base text-[#4B5563] max-w-2xl mx-auto leading-relaxed fade-up fade-up-d2">
            Log daily cash sales in 60 seconds by tap or Hinglish voice, scan supplier bills with
            Batch &amp; Expiry OCR, and automate 1-click WhatsApp carton reorders.
          </p>

          <div className="mt-4 flex justify-center fade-up fade-up-d2">
            <HeroLiveTicker />
          </div>

          {/* Dual CTA Buttons */}
          <div className="mt-5 sm:mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 fade-up fade-up-d2">
            {isLoggedIn ? (
              <>
                <Link
                  to="/dashboard"
                  className="iq-shimmer-cta inline-flex items-center gap-1.5 bg-[#007AFF] hover:bg-[#0066d6] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 sm:px-6 sm:py-3 rounded-md shadow-sm transition"
                >
                  <span>Go to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/sales/quick-tap"
                  className="bg-white hover:bg-slate-50 border border-slate-200 text-[#041C3A] text-xs sm:text-sm font-semibold px-4 py-2.5 sm:px-6 sm:py-3 rounded-md transition"
                >
                  Quick-Tap Sales
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/register"
                  className="iq-shimmer-cta bg-[#007AFF] hover:bg-[#0066d6] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 sm:px-6 sm:py-3 rounded-md shadow-sm transition"
                >
                  Start Free Trial
                </Link>
                <Link
                  to="/dashboard"
                  className="bg-white hover:bg-slate-50 border border-slate-200 text-[#041C3A] text-xs sm:text-sm font-semibold px-4 py-2.5 sm:px-6 sm:py-3 rounded-md transition"
                >
                  Live Demo
                </Link>
              </>
            )}
          </div>

          {/* Interactive SaaS Dashboard Window Preview + Floating Desktop Edge Widgets */}
          <div className="relative max-w-5xl mx-auto mt-6 sm:mt-11 lg:px-6 fade-up fade-up-d3">
            <HeroDashboardMockup />

            {/* Left Floating Metric Card (desktop edge overlay) */}
            <div className="iq-float-slow hidden lg:block absolute -left-4 bottom-10 w-44 bg-white rounded-xl shadow-xl border border-slate-100 p-4 text-center">
              <p className="text-[11px] font-bold text-[#041C3A] mb-2">Stock Health</p>
              <DonutRing percent={87} color="#007AFF" trackColor="#DBEAFE" size={62} />
              <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-[10px]">
                <div>
                  <p className="text-[#64748B]">Buffer</p>
                  <p className="font-extrabold text-[#041C3A]">1.65σ</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Service</p>
                  <p className="font-extrabold text-[#007AFF]">95%</p>
                </div>
              </div>
            </div>

            {/* Right Floating Metric Card (desktop edge overlay) */}
            <div className="iq-float-alt hidden lg:block absolute -right-4 bottom-16 w-44 bg-white rounded-xl shadow-xl border border-slate-100 p-4 text-center">
              <p className="text-[11px] font-bold text-[#041C3A] mb-2">Restock Progress</p>
              <DonutRing percent={73} color="#007AFF" trackColor="#E2E8F0" size={62} />
              <div className="mt-3 flex items-center justify-center gap-3 text-[10px] text-[#4B5563]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#007AFF]" /> Ordered
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-slate-200" /> Pending
                </span>
              </div>
            </div>

            {/* Compact 1-line Mobile App KPI strip under preview */}
            <div className="mt-3 flex items-center justify-center gap-4 text-[11px] font-semibold text-[#4B5563] lg:hidden">
              <span className="inline-flex items-center bg-white px-3 py-1 rounded-full border border-slate-200/80 shadow-2xs">
                87% Stock Health
              </span>
              <span className="inline-flex items-center bg-white px-3 py-1 rounded-full border border-slate-200/80 shadow-2xs">
                73% Restocked
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 3: TRUSTED ECOSYSTEM CAPABILITY STRIP (#FFFFFF) ──────── */}
      <section className="bg-white py-6 sm:py-12 border-b border-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-[11px] sm:text-sm font-semibold text-[#64748B]">
            Built for India&apos;s Modern Kirana &amp; Wholesale Ecosystem
          </p>

          <div className="mt-3 sm:mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-x-6 sm:gap-y-3">
            {ECOSYSTEM_ROW_1.map((item) => (
              <span
                key={item}
                className="inline-flex items-center px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-slate-50 border border-slate-200/80 text-[11px] sm:text-xs font-bold text-[#041C3A]"
              >
                {item}
              </span>
            ))}
          </div>

          <div className="mt-2 sm:mt-3 flex flex-wrap items-center justify-center gap-2 sm:gap-x-6 sm:gap-y-3">
            {ECOSYSTEM_ROW_2.map((item) => (
              <span
                key={item}
                className="inline-flex items-center px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-[#F8FAFC] border border-slate-200/70 text-[11px] sm:text-xs font-semibold text-[#4B5563]"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 4: ABOUT / VALUE SPLIT SECTION (#FFFFFF) ────────────── */}
      <section id="about" className="bg-white py-9 sm:py-14 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10 lg:gap-12 items-center">
            <div>
              <SparklePill>ABOUT INVENTIQ</SparklePill>
              <h2 className="mt-3 sm:mt-4 font-heading text-xl sm:text-3xl lg:text-4xl font-bold text-[#041C3A] tracking-tight leading-tight">
                Ultimate Application for Managing Kirana Sales, Stock &amp; Reorders
              </h2>
              <p className="mt-3 sm:mt-4 text-xs sm:text-base text-[#4B5563] leading-relaxed">
                InventIQ turns everyday shopkeeper cash sales and supplier paper bills into a
                forward-looking inventory co-pilot. Log daily sales by tap, Hinglish/Hindi voice, or
                Vyapar CSV, adjust safety buffers for late distributors, and avoid expired or dead
                shelf stock.
              </p>

              <div className="mt-5 sm:mt-8 flex flex-wrap items-center gap-6 sm:gap-10">
                <div>
                  <p className="font-heading text-2xl sm:text-4xl font-extrabold text-[#041C3A] tracking-tight">
                    <AnimatedNumber value={60} duration={900} />
                    <span className="text-[#007AFF]">sec</span>
                  </p>
                  <p className="mt-0.5 text-[11px] sm:text-sm font-medium text-[#64748B]">
                    Top-25 Quick-Tap Sales Entry
                  </p>
                </div>

                <div>
                  <p className="font-heading text-2xl sm:text-4xl font-extrabold text-[#041C3A] tracking-tight">
                    <AnimatedNumber value={28} duration={950} />
                    <span className="text-[#007AFF]">days</span>
                  </p>
                  <p className="mt-0.5 text-[11px] sm:text-sm font-medium text-[#64748B]">
                    Rolling WMA Demand Horizon
                  </p>
                </div>
              </div>
            </div>

            <ScrollReveal delay={120}>
              <div className="rounded-2xl overflow-hidden border border-slate-100 shadow-lg bg-slate-50 group">
                <img
                  src="/landing/newsletter-owners.jpg"
                  alt="Kirana store owners reviewing wholesale inventory and tablet orders"
                  className="w-full h-[180px] sm:h-[300px] lg:h-[360px] object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ── SECTION 5: INTERACTIVE MAIN FEATURES SHOWCASE (#FAF8F4) ─────── */}
      <section id="features" className="bg-[#FAF8F4] py-9 sm:py-14 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <SparklePill>MAIN FEATURES</SparklePill>
            <h2 className="mt-3 sm:mt-4 font-heading text-xl sm:text-3xl lg:text-4xl font-bold text-[#041C3A] tracking-tight leading-tight">
              Your Store Intelligence Gets Better
              <br className="hidden sm:inline" /> And Better Over Time.
            </h2>
          </div>

          {/* Mobile Compact Horizontal Tab Pills (< lg) so phone users don't scroll past 5 stacked boxes */}
          <div className="mt-5 flex lg:hidden items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {MAIN_FEATURE_TABS.map((tab, idx) => {
              const isActive = activeFeatureIdx === idx;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFeatureIdx(idx)}
                  className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                    isActive
                      ? 'bg-[#007AFF] text-white border-[#007AFF] shadow-xs'
                      : 'bg-white text-[#041C3A] border-slate-200'
                  }`}
                >
                  {tab.title}
                </button>
              );
            })}
          </div>

          <div className="mt-4 lg:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Desktop Left Column: 5 Interactive Clickable Tab Cards (~40%) */}
            <div className="hidden lg:block lg:col-span-5 space-y-3">
              {MAIN_FEATURE_TABS.map((tab, idx) => {
                const isActive = activeFeatureIdx === idx;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFeatureIdx(idx)}
                    className={`w-full text-left rounded-xl transition cursor-pointer ${
                      isActive
                        ? 'bg-white border-2 border-[#007AFF] p-5 shadow-sm'
                        : 'bg-white border border-slate-200 p-4 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`text-sm font-bold ${
                          isActive ? 'text-[#007AFF]' : 'text-[#041C3A]'
                        }`}
                      >
                        {tab.title}
                      </span>
                      {isActive ? (
                        <ArrowUpRight className="w-4 h-4 text-[#007AFF] shrink-0" />
                      ) : (
                        <ArrowRight className="w-4 h-4 text-[#64748B] shrink-0" />
                      )}
                    </div>
                    {isActive && (
                      <p className="mt-2.5 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                        {tab.description}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right Column: Dynamic Framed UI Preview (~60%) */}
            <div className="lg:col-span-7">
              <FeaturePreviewPanel tab={activeFeature} />
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 6: 6 CORE MODULES PASTEL-MESH GRID (#FFFFFF) ────────── */}
      <section id="modules" className="bg-white py-9 sm:py-14 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <SparklePill>CORE MODULES</SparklePill>
            <h2 className="mt-3 sm:mt-4 font-heading text-xl sm:text-3xl lg:text-4xl font-bold text-[#041C3A] tracking-tight leading-tight">
              Core Modules to Simplify and
              <br className="hidden sm:inline" /> Grow Your Kirana Business
            </h2>
          </div>

          <div className="mt-6 sm:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
            {CORE_MODULES.map((mod, idx) => {
              const Icon = MODULE_ICONS[mod.iconName];
              return (
                <ScrollReveal key={mod.title} delay={idx * 65}>
                  <SpotlightCard
                    className={`rounded-2xl border border-slate-100 bg-gradient-to-b ${mod.wash} p-4 text-left flex items-start gap-3.5 sm:block sm:p-7 lg:p-8 sm:text-center shadow-2xs h-full`}
                  >
                    <div className="relative z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#007AFF] text-white sm:mx-auto flex items-center justify-center shadow-sm shrink-0">
                      <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <div className="relative z-10 min-w-0">
                      <h3 className="sm:mt-5 font-heading text-sm sm:text-lg font-bold text-[#041C3A]">
                        {mod.title}
                      </h3>
                      <p className="mt-1 sm:mt-2.5 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                        {mod.description}
                      </p>
                    </div>
                  </SpotlightCard>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SECTION 7: DARK NAVY WORKFLOW SHOWCASE BANNER (#021D3A) ──────── */}
      <section className="relative bg-[#021D3A] text-white py-9 sm:py-14 lg:py-20 overflow-hidden">
        {/* Deep blue organic background wave */}
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
        >
          <path
            d="M0 90 C360 190, 720 -20, 1440 120 L1440 360 L0 360 Z"
            fill="#063160"
          />
        </svg>

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-[270px_1fr] gap-5 md:gap-10 lg:gap-12 items-center">
            {/* Desktop Square Portrait */}
            <div className="hidden md:block rounded-2xl overflow-hidden border border-white/15 shadow-2xl mx-auto w-full max-w-[270px]">
              <img
                src="/landing/hero-storekeeper.jpg"
                alt="Kirana shopkeeper inspecting stocked grocery aisles with tablet"
                className="w-full h-[290px] object-cover object-top"
              />
            </div>

            <div>
              <div key={activeStoryIdx} className="iq-panel-enter">
                {/* Compact Mobile Author/Photo Header (< md) */}
                <div className="flex md:hidden items-center gap-3 mb-3">
                  <img
                    src="/landing/hero-storekeeper.jpg"
                    alt="Kirana shopkeeper"
                    className="w-12 h-12 rounded-xl object-cover object-top border border-white/20 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-semibold text-sky-200">
                      {activeStory.store}
                    </span>
                    <p className="text-xs font-bold text-white mt-0.5 truncate">{activeStory.author}</p>
                  </div>
                </div>

                <div className="hidden md:block text-5xl font-serif text-white/25 leading-none select-none">“</div>
                <span className="hidden md:inline-block mt-1 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-sky-200">
                  {activeStory.store}
                </span>
                <blockquote className="mt-1 md:mt-4 text-sm sm:text-xl md:text-2xl font-medium leading-relaxed text-white">
                  {activeStory.quote}
                </blockquote>

                <div className="hidden md:block mt-6">
                  <p className="text-sm font-bold text-white">{activeStory.author}</p>
                  <p className="text-xs text-slate-300 mt-0.5">{activeStory.role}</p>
                </div>
              </div>

              <div className="mt-4 md:mt-6 flex items-center justify-between md:justify-start gap-3">
                <p className="md:hidden text-[11px] text-slate-300">{activeStory.role}</p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => cycleStory(-1)}
                    aria-label="Previous workflow story"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-white/20 hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => cycleStory(1)}
                    aria-label="Next workflow story"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-white/20 hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 8: CONTACT US SPLIT CARD (#FFFFFF) ──────────────────── */}
      <section id="contact" className="bg-white py-9 sm:py-14 lg:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-6 sm:mb-10">
            <SparklePill>CONTACT NOW</SparklePill>
            <h2 className="mt-3 sm:mt-4 font-heading text-xl sm:text-3xl lg:text-4xl font-bold text-[#041C3A] tracking-tight">
              We&apos;d Love to Hear From You
            </h2>
          </div>

          <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-2.5 sm:p-3 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
            {/* Left Image Panel with Midnight Navy Bottom Overlay */}
            <div className="md:col-span-5 relative rounded-xl overflow-hidden min-h-[145px] sm:min-h-[220px] md:min-h-[380px]">
              <img
                src="/landing/newsletter-owners.jpg"
                alt="InventIQ store support team"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#021D3A]/95 via-[#021D3A]/50 to-transparent flex flex-col justify-end p-4 sm:p-6 text-white">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-sky-300">
                  Built for India
                </p>
                <p className="text-xs sm:text-sm font-medium mt-0.5 text-white/95">
                  Kirana Retail Onboarding &amp; Support
                </p>

                <p className="hidden sm:block text-xs font-bold uppercase tracking-wider text-sky-300 mt-5">
                  Get in Touch
                </p>
                <p className="hidden sm:block text-sm text-white/95 mt-1">
                  Use the contact form or in-app settings
                </p>
                <p className="hidden sm:block text-xs text-slate-300 mt-0.5">
                  Web PWA &amp; Android Ready · MongoDB Atlas Synced
                </p>
              </div>
            </div>

            {/* Right Form Panel */}
            <div className="md:col-span-7 p-3 sm:p-6 lg:p-7">
              <h3 className="font-heading text-lg sm:text-xl font-bold text-[#041C3A]">Get in Touch</h3>
              <p className="mt-1 text-xs sm:text-sm text-[#64748B]">
                Questions about onboarding products, CSV imports, or OCR invoices? Send us a note.
              </p>

              <form onSubmit={handleContactSubmit} className="mt-4 space-y-3 sm:space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-[11px] font-bold uppercase tracking-wider text-[#4B5563] mb-1"
                    >
                      Name
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      value={contactForm.name}
                      onChange={handleContactChange}
                      placeholder="Ramesh Kumar"
                      className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 text-[#041C3A] placeholder-slate-400 focus:border-[#007AFF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-[11px] font-bold uppercase tracking-wider text-[#4B5563] mb-1"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      value={contactForm.email}
                      onChange={handleContactChange}
                      placeholder="owner@store.com"
                      className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 text-[#041C3A] placeholder-slate-400 focus:border-[#007AFF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-store"
                      className="block text-[11px] font-bold uppercase tracking-wider text-[#4B5563] mb-1"
                    >
                      Shop Name
                    </label>
                    <input
                      id="contact-store"
                      name="storeName"
                      type="text"
                      value={contactForm.storeName}
                      onChange={handleContactChange}
                      placeholder="Om Sai Kirana"
                      className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 text-[#041C3A] placeholder-slate-400 focus:border-[#007AFF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-[11px] font-bold uppercase tracking-wider text-[#4B5563] mb-1"
                    >
                      Phone
                    </label>
                    <input
                      id="contact-phone"
                      name="phone"
                      type="tel"
                      value={contactForm.phone}
                      onChange={handleContactChange}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 text-[#041C3A] placeholder-slate-400 focus:border-[#007AFF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#4B5563] mb-1"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={2}
                    value={contactForm.message}
                    onChange={handleContactChange}
                    placeholder="Tell us about your store workflow or question..."
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 text-[#041C3A] placeholder-slate-400 focus:border-[#007AFF] focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto bg-[#007AFF] hover:bg-[#0066d6] text-white text-sm font-semibold px-6 py-2.5 rounded-md shadow-xs transition cursor-pointer"
                >
                  Send Message
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 9: CONVERSATIONAL STAGGERED CHAT-STYLE FAQ (#FAF8F4) ─── */}
      <section id="faq" className="bg-[#FAF8F4] py-9 sm:py-14 lg:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-6 sm:mb-10">
            <SparklePill>TRENDING FAQS</SparklePill>
            <h2 className="mt-3 sm:mt-4 font-heading text-xl sm:text-3xl lg:text-4xl font-bold text-[#041C3A] tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="max-w-2xl mx-auto space-y-3 sm:space-y-4">
            {CHAT_FAQS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.code} className="space-y-2">
                  <div className="flex items-start gap-2.5 sm:gap-3">
                    <span className="mt-2.5 sm:mt-3.5 text-[11px] sm:text-xs font-extrabold text-[#64748B] w-5 sm:w-6 shrink-0">
                      {item.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx((prev) => (prev === idx ? -1 : idx))}
                      aria-expanded={isOpen}
                      className={`text-left bg-white rounded-xl px-3.5 py-2.5 sm:px-5 sm:py-3.5 shadow-sm border transition cursor-pointer max-w-lg ${
                        isOpen
                          ? 'border-[#007AFF] text-[#041C3A]'
                          : 'border-slate-100 text-[#041C3A] hover:border-slate-200'
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-semibold leading-snug">
                        {item.question}
                      </span>
                    </button>
                  </div>

                  {isOpen && (
                    <div className="iq-reply-pop flex items-end justify-end gap-2 sm:gap-3 pl-5 sm:pl-14">
                      <div className="bg-white rounded-xl px-3.5 py-2.5 sm:px-5 sm:py-3.5 shadow-sm border border-[#BFDBFE] text-xs sm:text-sm text-[#4B5563] leading-relaxed max-w-lg">
                        {item.answer}
                      </div>
                      <span className="mb-2.5 sm:mb-3 text-[11px] sm:text-xs font-extrabold text-[#007AFF] shrink-0">
                        Ans
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── SECTION 10: COMPACT MOBILE / DESKTOP WATERMARK FOOTER (#021D3A) */}
      <footer className="relative bg-[#021D3A] text-white pt-8 pb-5 sm:pt-14 sm:pb-6 overflow-hidden">
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-10 pb-6 sm:pb-16 lg:pb-24">
            {/* Left Newsletter + Consent */}
            <div className="md:col-span-5">
              <a href="#home" className="inline-flex items-center gap-2 group">
                <BrandLogo size={32} className="transition-transform duration-200 group-hover:scale-105" />
                <span className="font-heading text-base sm:text-lg font-extrabold tracking-tight text-white">
                  InventIQ
                </span>
              </a>

              <p className="mt-3 sm:mt-5 text-xs sm:text-sm font-semibold text-white">Subscribe for Store Tips</p>
              <form onSubmit={handleFooterSubscribe} className="mt-2 sm:mt-3 max-w-sm space-y-2 sm:space-y-3">
                <div className="flex items-center bg-[#0B2A4D] border border-white/10 rounded-md overflow-hidden p-1">
                  <label htmlFor="footer-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="footer-email"
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="Email address"
                    className="flex-1 bg-transparent px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs sm:text-sm text-white placeholder-slate-400 outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Subscribe"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded bg-[#007AFF] hover:bg-[#0066d6] text-white flex items-center justify-center transition shrink-0 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>

                <label className="flex items-center gap-2 text-[11px] sm:text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreedPolicy}
                    onChange={(e) => setAgreedPolicy(e.target.checked)}
                    className="rounded border-white/20 bg-[#0B2A4D] text-[#007AFF]"
                  />
                  <span>
                    I agree to the{' '}
                    <Link to="/privacy" className="underline hover:text-white">
                      Privacy Policy
                    </Link>
                  </span>
                </label>
              </form>
            </div>

            {/* Right 3 Link Columns (Fits side-by-side in 1 compact row even on phones) */}
            <div className="md:col-span-7 grid grid-cols-3 gap-3 sm:gap-8">
              {FOOTER_COLUMNS.map((col) => (
                <div key={col.title}>
                  <h3 className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-2 sm:mb-3.5">
                    {col.title}
                  </h3>
                  <ul className="space-y-1.5 sm:space-y-2.5 text-[11px] sm:text-sm text-slate-300">
                    {col.links.map((item) => {
                      let resolvedTo = item.to;
                      let resolvedLabel = item.label;
                      if (isLoggedIn && item.to === '/login') {
                        resolvedTo = '/dashboard';
                        resolvedLabel = 'Dashboard';
                      } else if (isLoggedIn && item.to === '/register') {
                        resolvedTo = '/sales/quick-tap';
                        resolvedLabel = 'Quick-Tap';
                      }
                      return (
                        <li key={item.label}>
                          {resolvedTo ? (
                            <Link to={resolvedTo} className="hover:text-white transition truncate block">
                              {resolvedLabel}
                            </Link>
                          ) : item.external ? (
                            <a
                              href={item.external}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:text-white transition truncate block"
                            >
                              {resolvedLabel}
                            </a>
                          ) : (
                            <a href={item.href} className="hover:text-white transition truncate block">
                              {resolvedLabel}
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-3.5 sm:pt-5 flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] sm:text-xs text-slate-400 text-center">
            <p>© 2026 InventIQ. All rights reserved.</p>
            <p className="hidden sm:block">Built for Neighborhood Kirana Retailers</p>
          </div>
        </div>

        {/* Giant INVENTIQ Watermark Layer (Desktop / Tablet only) */}
        <FooterWatermark />
      </footer>
      </div>
    </div>
  );
}
