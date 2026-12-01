import React from 'react';
import {
  Cpu,
  CircuitBoard,
  Network,
  Code2,
  Database,
  Globe,
  Layers,
  Terminal,
  Wifi,
  Binary,
  Cloud,
  Server,
  Braces,
  Workflow,
  Laptop,
  Share2,
} from 'lucide-react';

interface FloatingTechItem {
  id: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  top: string;
  left?: string;
  right?: string;
  sizeClass: string;
  iconSizeClass: string;
  tone: 'blue' | 'yellow' | 'navy';
  reverse?: boolean;
  duration: string;
  delay: string;
  hideOnMobile?: boolean;
}

const FLOATING_TECH_ITEMS: FloatingTechItem[] = [
  {
    id: 'cpu-top-left',
    Icon: Cpu,
    top: '14%',
    left: '2.5%',
    sizeClass: 'w-11 h-11',
    iconSizeClass: 'w-5 h-5',
    tone: 'blue',
    duration: '15s',
    delay: '0s',
  },
  {
    id: 'network-top-right',
    Icon: Network,
    top: '16%',
    right: '3%',
    sizeClass: 'w-12 h-12',
    iconSizeClass: 'w-6 h-6',
    tone: 'yellow',
    reverse: true,
    duration: '18s',
    delay: '-3s',
  },
  {
    id: 'code-upper-left',
    Icon: Code2,
    top: '27%',
    left: '6%',
    sizeClass: 'w-10 h-10',
    iconSizeClass: 'w-4 h-4',
    tone: 'yellow',
    reverse: true,
    duration: '17s',
    delay: '-5s',
    hideOnMobile: true,
  },
  {
    id: 'circuit-upper-right',
    Icon: CircuitBoard,
    top: '29%',
    right: '5.5%',
    sizeClass: 'w-11 h-11',
    iconSizeClass: 'w-5 h-5',
    tone: 'blue',
    duration: '20s',
    delay: '-2s',
  },
  {
    id: 'database-mid-left',
    Icon: Database,
    top: '41%',
    left: '2%',
    sizeClass: 'w-10 h-10',
    iconSizeClass: 'w-5 h-5',
    tone: 'navy',
    duration: '16s',
    delay: '-7s',
  },
  {
    id: 'globe-mid-right',
    Icon: Globe,
    top: '44%',
    right: '2.5%',
    sizeClass: 'w-12 h-12',
    iconSizeClass: 'w-6 h-6',
    tone: 'blue',
    reverse: true,
    duration: '19s',
    delay: '-4s',
  },
  {
    id: 'binary-center-left',
    Icon: Binary,
    top: '54%',
    left: '7%',
    sizeClass: 'w-9 h-9',
    iconSizeClass: 'w-4 h-4',
    tone: 'yellow',
    duration: '14s',
    delay: '-6s',
    hideOnMobile: true,
  },
  {
    id: 'workflow-center-right',
    Icon: Workflow,
    top: '57%',
    right: '6.5%',
    sizeClass: 'w-10 h-10',
    iconSizeClass: 'w-5 h-5',
    tone: 'yellow',
    reverse: true,
    duration: '16s',
    delay: '-9s',
    hideOnMobile: true,
  },
  {
    id: 'terminal-lower-left',
    Icon: Terminal,
    top: '68%',
    left: '3%',
    sizeClass: 'w-11 h-11',
    iconSizeClass: 'w-5 h-5',
    tone: 'blue',
    reverse: true,
    duration: '18s',
    delay: '-1.5s',
  },
  {
    id: 'cloud-lower-right',
    Icon: Cloud,
    top: '71%',
    right: '3.2%',
    sizeClass: 'w-11 h-11',
    iconSizeClass: 'w-5 h-5',
    tone: 'navy',
    duration: '17s',
    delay: '-8s',
  },
  {
    id: 'layers-bottom-left',
    Icon: Layers,
    top: '82%',
    left: '5.5%',
    sizeClass: 'w-10 h-10',
    iconSizeClass: 'w-5 h-5',
    tone: 'yellow',
    duration: '15s',
    delay: '-4.5s',
  },
  {
    id: 'wifi-bottom-right',
    Icon: Wifi,
    top: '84%',
    right: '5%',
    sizeClass: 'w-10 h-10',
    iconSizeClass: 'w-5 h-5',
    tone: 'blue',
    reverse: true,
    duration: '16s',
    delay: '-2.5s',
  },
  {
    id: 'braces-top-inner-left',
    Icon: Braces,
    top: '21%',
    left: '14%',
    sizeClass: 'w-9 h-9',
    iconSizeClass: 'w-4 h-4',
    tone: 'blue',
    duration: '21s',
    delay: '-11s',
    hideOnMobile: true,
  },
  {
    id: 'share-top-inner-right',
    Icon: Share2,
    top: '36%',
    right: '13%',
    sizeClass: 'w-9 h-9',
    iconSizeClass: 'w-4 h-4',
    tone: 'yellow',
    reverse: true,
    duration: '19s',
    delay: '-6.5s',
    hideOnMobile: true,
  },
  {
    id: 'laptop-lower-inner-left',
    Icon: Laptop,
    top: '75%',
    left: '13%',
    sizeClass: 'w-9 h-9',
    iconSizeClass: 'w-4 h-4',
    tone: 'blue',
    duration: '20s',
    delay: '-10s',
    hideOnMobile: true,
  },
  {
    id: 'server-lower-inner-right',
    Icon: Server,
    top: '64%',
    right: '12.5%',
    sizeClass: 'w-9 h-9',
    iconSizeClass: 'w-4 h-4',
    tone: 'navy',
    reverse: true,
    duration: '17s',
    delay: '-3.5s',
    hideOnMobile: true,
  },
];

export default function TechFloatingBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-10 overflow-hidden"
    >
      {/* Subtle technological circuit lines & node network on left & right margins */}
      <svg
        className="absolute inset-0 w-full h-full opacity-35"
        viewBox="0 0 1440 900"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Left technological circuit traces */}
        <path
          d="M36 120 L110 120 L145 155 L145 265 L85 325 L85 470 L150 535 L150 675 L70 755"
          stroke="#3b82f6"
          strokeWidth="1.2"
          strokeDasharray="4 6"
          strokeOpacity="0.42"
        />
        <path
          d="M18 310 L75 310 L115 350 L115 430"
          stroke="#eab308"
          strokeWidth="1.2"
          strokeDasharray="3 5"
          strokeOpacity="0.5"
        />

        {/* Right technological circuit traces */}
        <path
          d="M1404 140 L1325 140 L1290 175 L1290 295 L1355 360 L1355 510 L1295 570 L1295 720 L1370 795"
          stroke="#3b82f6"
          strokeWidth="1.2"
          strokeDasharray="4 6"
          strokeOpacity="0.42"
        />
        <path
          d="M1420 420 L1355 420 L1315 460 L1315 550"
          stroke="#eab308"
          strokeWidth="1.2"
          strokeDasharray="3 5"
          strokeOpacity="0.5"
        />

        {/*Glowing circuit connection nodes */}
        <circle cx="110" cy="120" r="3" fill="#3b82f6" fillOpacity="0.45" />
        <circle cx="145" cy="265" r="3.5" fill="#eab308" fillOpacity="0.6" />
        <circle cx="85" cy="470" r="3" fill="#1d4ed8" fillOpacity="0.45" />
        <circle cx="150" cy="675" r="3.5" fill="#eab308" fillOpacity="0.6" />
        <circle cx="1325" cy="140" r="3.5" fill="#eab308" fillOpacity="0.6" />
        <circle cx="1290" cy="295" r="3" fill="#3b82f6" fillOpacity="0.45" />
        <circle cx="1355" cy="510" r="3.5" fill="#eab308" fillOpacity="0.6" />
        <circle cx="1295" cy="720" r="3" fill="#1d4ed8" fillOpacity="0.45" />
      </svg>

      {/* Floating technological icons */}
      {FLOATING_TECH_ITEMS.map((item) => {
        const {
          id,
          Icon,
          top,
          left,
          right,
          sizeClass,
          iconSizeClass,
          tone,
          reverse,
          duration,
          delay,
          hideOnMobile,
        } = item;

        const toneStyles =
          tone === 'yellow'
            ? 'bg-yellow-50/45 border-yellow-300/45 text-yellow-500/55 shadow-[0_4px_20px_-4px_rgba(250,204,21,0.18)]'
            : tone === 'navy'
            ? 'bg-blue-50/35 border-blue-300/35 text-blue-900/35 shadow-[0_4px_20px_-4px_rgba(30,58,138,0.12)]'
            : 'bg-blue-50/40 border-blue-200/45 text-blue-600/40 shadow-[0_4px_20px_-4px_rgba(37,99,235,0.14)]';

        const dotColor =
          tone === 'yellow'
            ? 'bg-yellow-400/65'
            : tone === 'navy'
            ? 'bg-blue-800/45'
            : 'bg-blue-500/50';

        return (
          <div
            key={id}
            style={
              {
                top,
                left,
                right,
                '--float-duration': duration,
                '--float-delay': delay,
              } as React.CSSProperties
            }
            className={`absolute ${hideOnMobile ? 'hidden md:flex' : 'flex'} ${
              reverse ? 'tech-float-reverse' : 'tech-float-slow'
            } ${sizeClass} rounded-xl border backdrop-blur-[1px] items-center justify-center ${toneStyles}`}
          >
            <span
              className={`tech-node-pulse absolute -top-1 -right-1 w-2 h-2 rounded-full ${dotColor}`}
            />
            <Icon className={iconSizeClass} strokeWidth={1.6} />
          </div>
        );
      })}
    </div>
  );
}
