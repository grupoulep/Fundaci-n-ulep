import React, { useState } from 'react';
import {
  ArrowUpRight,
  GraduationCap,
  ChevronDown,
  Menu,
  X,
  MapPin,
  Phone,
  Mail,
  Clock,
  Facebook,
  Instagram,
  Linkedin,
  Youtube
} from 'lucide-react';
import { withBase } from '../security/paths';
import { getMediaData, getOrgData } from '../security/vault';
import ChatFlowBubble from './ChatFlowBubble';

interface SiteLayoutProps {
  children: React.ReactNode;
  subHeader?: React.ReactNode;
}

interface SubItem {
  label: string;
  href?: string;
  targetId?: string;
}

interface MenuItem {
  title: string;
  href?: string;
  subitems: SubItem[];
}

const menuItems: MenuItem[] = [
  {
    title: 'ULEP',
    href: '/',
    subitems: []
  },
  {
    title: 'CURSOS',
    href: '/estudiantes.html',
    subitems: []
  },
  {
    title: 'EMPRESA',
    href: '/empresa.html',
    subitems: []
  },
  {
    title: 'TRÁMITES',
    href: '/tramites.html',
    subitems: []
  },
  {
    title: 'TRANSPARENCIA',
    href: '/transparencia.html',
    subitems: []
  }
];

export default function SiteLayout({ children, subHeader }: SiteLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openSubmenuIndex, setOpenSubmenuIndex] = useState<number | null>(null);
  const org = getOrgData();
  const media = getMediaData();

  const handleSubitemClick = (e: React.MouseEvent<HTMLAnchorElement>, sub: SubItem) => {
    if (sub.targetId) {
      const targetEl = document.getElementById(sub.targetId);
      if (targetEl) {
        e.preventDefault();
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setMobileMenuOpen(false);
        setOpenSubmenuIndex(null);
        return;
      }
    }
    if (!sub.href) {
      e.preventDefault();
    }
  };

  return (
    <div className="min-h-screen bg-surface text-ink flex flex-col">
      {/* Sticky Navigation Header */}
      <header className="w-full bg-surface border-b border-border-subtle sticky top-0 z-50">
        <div className="w-full max-w-6xl mx-auto px-4 sm:px-6">
          <div className="w-full flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-2 sm:gap-4 py-2 sm:py-2.5">
            {/* Brand Logo on Left */}
            <a
              href={withBase('/')}
              aria-label="Ir al inicio de Fundación ULEP"
              className="shrink-0 flex items-center justify-self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-md"
            >
              <img
                src={withBase(media.logoPrimary)}
                alt="Fundación ULEP Logo"
                className="w-[80px] h-[66px] object-contain"
              />
            </a>

            {/* Desktop Navigation Menu */}
            <nav className="hidden md:flex items-center justify-center justify-self-center">
              <ul className="flex flex-wrap justify-center items-center gap-0.5 lg:gap-3">
                {menuItems.map((item, index) => {
                  const hasSubitems = item.subitems.length > 0;
                  return (
                    <li key={index} className="relative group py-1">
                      <a
                        href={item.href ? withBase(item.href) : '#'}
                        onClick={item.href ? undefined : (e) => e.preventDefault()}
                        className="relative flex items-center gap-1 px-2.5 lg:px-3 py-1.5 text-xs lg:text-[15px] font-medium tracking-wide text-brand-dark hover:text-brand rounded-md hover:bg-sky-50/70 transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 after:content-[''] after:absolute after:left-2.5 after:right-2.5 after:bottom-0 after:h-[2px] after:rounded-full after:bg-gradient-to-r after:from-sky-400 after:to-blue-600 after:scale-x-0 after:origin-center after:transition-transform after:duration-300 after:ease-out hover:after:scale-x-100 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      >
                        {item.title}
                        {hasSubitems && (
                          <ChevronDown className="w-4 h-4 text-brand transition-transform duration-200 group-hover:rotate-180" />
                        )}
                      </a>

                      {/* Dropdown List */}
                      {hasSubitems && (
                        <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 w-56 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                          <div className="bg-surface rounded-lg shadow-sm border border-border-subtle overflow-hidden py-1">
                            {item.subitems.map((sub, subIdx) => (
                              <a
                                key={subIdx}
                                href={sub.href ? withBase(sub.href) : '#'}
                                onClick={(e) => handleSubitemClick(e, sub)}
                                className="block px-4 py-2.5 text-sm text-ink hover:bg-brand hover:text-on-brand transition-colors"
                              >
                                {sub.label}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Right Slot: Animated Campus CTA Button + Mobile Menu Toggle */}
            <div className="flex items-center justify-self-end gap-2">
              <a
                href="https://campus.fundacionulep.fun/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ingresar al Campus Virtual"
                className="group relative overflow-hidden inline-flex items-center justify-center gap-2 min-h-[40px] md:min-h-[42px] pl-3 pr-3 md:pl-3.5 md:pr-2 py-1.5 rounded-xl bg-brand-dark hover:bg-brand text-on-brand text-xs md:text-sm font-bold tracking-tight border border-brand-dark hover:border-brand shadow-[0_2px_10px_-2px_rgba(23,37,84,0.32)] hover:shadow-[0_8px_20px_-6px_rgba(29,78,216,0.48)] transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/15 to-transparent"
                />
                <GraduationCap
                  aria-hidden="true"
                  className="relative z-10 w-4 h-4 text-accent group-hover:text-white transition-colors duration-200 shrink-0"
                />
                <span className="relative z-10">Campus</span>
                <span
                  aria-hidden="true"
                  className="relative z-10 hidden md:inline-flex w-6 h-6 rounded-lg bg-white/10 group-hover:bg-white/20 items-center justify-center transition-colors duration-200 shrink-0"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-accent group-hover:text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </a>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-brand-dark hover:bg-surface-secondary hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand transition-colors cursor-pointer"
                aria-label="Menú principal"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-6 h-6 text-brand" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Navigation Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-surface border-t border-border-subtle px-4 py-2.5 shadow-sm">
            <ul className="flex flex-col divide-y divide-border-subtle">
              {menuItems.map((item, index) => {
                const hasSubitems = item.subitems.length > 0;
                return (
                  <li key={index} className="py-0.5">
                    {hasSubitems ? (
                      <>
                        <div
                          onClick={() => setOpenSubmenuIndex(openSubmenuIndex === index ? null : index)}
                          className="flex items-center justify-between min-h-[44px] px-2 text-[15px] font-semibold text-ink cursor-pointer rounded-lg hover:bg-surface-secondary"
                        >
                          {item.href ? (
                            <a
                              href={withBase(item.href)}
                              onClick={(e) => e.stopPropagation()}
                              className="hover:text-brand transition-colors"
                            >
                              {item.title}
                            </a>
                          ) : (
                            <span>{item.title}</span>
                          )}
                          <ChevronDown
                            className={`w-4 h-4 text-brand transition-transform duration-200 ${
                              openSubmenuIndex === index ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                        {openSubmenuIndex === index && (
                          <ul className="pl-4 py-1.5 space-y-1 bg-surface-secondary rounded-md mb-1">
                            {item.subitems.map((sub, subIdx) => (
                              <li key={subIdx}>
                                <a
                                  href={sub.href ? withBase(sub.href) : '#'}
                                  onClick={(e) => handleSubitemClick(e, sub)}
                                  className="flex items-center min-h-[40px] px-2 text-sm text-ink-muted hover:text-brand"
                                >
                                  {sub.label}
                                </a>
                              </li>
                            ))}
                          </ul>
                        )}
                      </>
                    ) : (
                      <a
                        href={item.href ? withBase(item.href) : '#'}
                        className="flex items-center min-h-[44px] px-2.5 text-[15px] font-bold text-ink hover:text-brand hover:bg-surface-secondary rounded-lg transition-colors"
                      >
                        {item.title}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {/* Optional Page-Specific Secondary Header Bar */}
        {subHeader}
      </header>

      {/* Page Content */}
      {children}

      {/* Institutional Footer */}
      <footer className="w-full bg-brand-dark text-on-brand mt-auto border-t-[3px] border-accent">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8 sm:gap-10 lg:gap-12">
            {/* Brand Column */}
            <div className="col-span-2 lg:col-span-1 space-y-4 sm:space-y-5">
              <a
                href={withBase('/')}
                className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                aria-label="Inicio Fundación ULEP"
              >
                <img
                  src={withBase(media.logoFooter)}
                  alt="Fundación ULEP Logo"
                  className="h-12 sm:h-16 object-contain"
                />
              </a>
              <p className="text-[13px] sm:text-sm text-on-brand/85 leading-relaxed max-w-xs">
                Comprometidos con la educación, el acompañamiento integral y el desarrollo social sostenible de nuestra comunidad.
              </p>
              <div className="flex items-center gap-2.5 sm:gap-3 pt-0.5">
                {[
                  { label: 'Facebook', icon: Facebook },
                  { label: 'Instagram', icon: Instagram },
                  { label: 'LinkedIn', icon: Linkedin },
                  { label: 'YouTube', icon: Youtube }
                ].map(({ label, icon: Icon }) => (
                  <a
                    key={label}
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    aria-label={label}
                    className="w-10 h-10 rounded-lg bg-on-brand/10 hover:bg-accent text-on-brand hover:text-ink flex items-center justify-center transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>

            {/* Quick Navigation */}
            <div className="col-span-1">
              <h3 className="text-[13px] sm:text-sm font-bold text-on-brand tracking-wider mb-3.5 sm:mb-5 pb-1.5 sm:pb-2 border-b border-white/25 inline-block">
                Navegación
              </h3>
              <ul className="space-y-2.5 sm:space-y-3 text-[13px] sm:text-sm">
                {[
                  { label: 'Inicio', href: '/' },
                  { label: 'Estudiantes', href: '/estudiantes.html' },
                  { label: 'Empresa', href: '/empresa.html' },
                  { label: 'Trámites', href: '/tramites.html' },
                  { label: 'Transparencia', href: '/transparencia.html' }
                ].map((link) => (
                  <li key={link.label}>
                    <a
                      href={withBase(link.href)}
                      className="inline-block py-0.5 text-on-brand/85 hover:text-accent hover:underline underline-offset-4 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Services */}
            <div className="col-span-1">
              <h3 className="text-[13px] sm:text-sm font-bold text-on-brand tracking-wider mb-3.5 sm:mb-5 pb-1.5 sm:pb-2 border-b border-white/25 inline-block">
                Servicios en Línea
              </h3>
              <ul className="space-y-2.5 sm:space-y-3 text-[13px] sm:text-sm">
                {[
                  { label: 'Consulta tus Pagos', href: '/tramites.html#consulta-pagos' },
                  { label: 'Paz y Salvo', href: '/tramites.html#paz-y-salvo' },
                  { label: 'Donaciones', href: '/tramites.html#donaciones' },
                  { label: 'Diligencia tu PQRS', href: '/tramites.html#pqrs' },
                  { label: 'Preguntas Frecuentes', href: '/tramites.html#preguntas-frecuentes' }
                ].map((service) => (
                  <li key={service.label}>
                    <a
                      href={service.href ? withBase(service.href) : '#'}
                      onClick={service.href ? undefined : (e) => e.preventDefault()}
                      className="inline-block py-0.5 text-on-brand/85 hover:text-accent hover:underline underline-offset-4 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
                    >
                      {service.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact Info */}
            <div className="col-span-2 lg:col-span-1">
              <h3 className="text-[13px] sm:text-sm font-bold text-on-brand tracking-wider mb-3.5 sm:mb-5 pb-1.5 sm:pb-2 border-b border-white/25 inline-block">
                Contacto y Horarios
              </h3>
              <ul className="space-y-3 sm:space-y-3.5 text-[13px] sm:text-sm text-on-brand/85">
                <li className="flex items-start gap-2.5 sm:gap-3">
                  <MapPin className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                  <span>{org.addressShort}</span>
                </li>
                <li className="flex items-start gap-2.5 sm:gap-3">
                  <Phone className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                  <span className="tabular-nums">{org.phonesDash}</span>
                </li>
                <li className="flex items-start gap-2.5 sm:gap-3">
                  <Mail className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                  <a
                    href={`mailto:${org.emailLegal}`}
                    className="hover:text-accent transition-colors break-all"
                  >
                    {org.emailLegal}
                  </a>
                </li>
                <li className="flex items-start gap-2.5 sm:gap-3">
                  <Clock className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                  <span>{org.schedule}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright Bar */}
          <div className="mt-8 sm:mt-12 pt-5 sm:pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-center sm:text-left text-xs text-on-brand/80">
            <p>
              <span className="text-accent font-semibold">©</span> {new Date().getFullYear()} Fundación ULEP. Todos los derechos reservados.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 leading-relaxed">
              <a
                href={withBase('/politica-privacidad.html')}
                className="hover:text-on-brand hover:underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                Política de Privacidad y Tratamiento de Datos Personales
              </a>
              <span aria-hidden="true" className="text-accent font-bold">·</span>
              <a
                href={withBase('/terminos-de-uso.html')}
                className="hover:text-on-brand hover:underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded"
              >
                Términos de Uso
              </a>
            </div>
          </div>
        </div>
      </footer>

      <ChatFlowBubble />
    </div>
  );
}
