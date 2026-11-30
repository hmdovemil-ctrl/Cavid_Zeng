import { useEffect, useRef, useState } from 'react';
import { ChevronsLeft, ChevronsRight, Phone, PhoneOff } from 'lucide-react';
import {
  CharacterDefinition,
  SwipeDecision,
  clampSwipeOffset,
  evaluateSwipeGesture,
} from '../engine/scenarios';
import { triggerHaptic } from '../utils/haptics';
import { PoliceAvatar } from './PoliceAvatar';

interface IncomingCallScreenProps {
  character: CharacterDefinition;
  onAnswer: () => void;
  onDecline: () => void;
}

const HANDLE_SIZE_PX = 64;
const TRACK_PADDING_PX = 16;

export function IncomingCallScreen({
  character,
  onAnswer,
  onDecline,
}: IncomingCallScreenProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const startXRef = useRef<number>(0);
  const maxTravelRef = useRef<number>(112);
  const isDraggingRef = useRef<boolean>(false);
  const dragXRef = useRef<number>(0);
  const lastThresholdRef = useRef<SwipeDecision>('none');

  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Measure horizontal travel distance whenever rendered/resized
  const measureMaxTravel = (): number => {
    const trackWidth = trackRef.current?.getBoundingClientRect().width ?? 320;
    const travel = Math.max(60, (trackWidth - HANDLE_SIZE_PX - TRACK_PADDING_PX) / 2);
    maxTravelRef.current = travel;
    return travel;
  };

  useEffect(() => {
    measureMaxTravel();
    const handleResize = () => measureMaxTravel();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    measureMaxTravel();
    startXRef.current = e.clientX;
    dragXRef.current = 0;
    lastThresholdRef.current = 'none';
    isDraggingRef.current = true;
    setIsDragging(true);
    triggerHaptic('slider-grab');
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const rawDelta = e.clientX - startXRef.current;
    const clamped = clampSwipeOffset(rawDelta, maxTravelRef.current);
    dragXRef.current = clamped;
    setDragX(clamped);

    const thresholdState = evaluateSwipeGesture(clamped, maxTravelRef.current, 0.55);
    if (thresholdState !== 'none' && thresholdState !== lastThresholdRef.current) {
      triggerHaptic('slider-threshold');
    }
    lastThresholdRef.current = thresholdState;
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const decision = evaluateSwipeGesture(dragXRef.current, maxTravelRef.current, 0.55);
    lastThresholdRef.current = 'none';
    if (decision === 'answer') {
      triggerHaptic('call-answer');
      dragXRef.current = maxTravelRef.current;
      setDragX(maxTravelRef.current);
      onAnswer();
      return;
    }
    if (decision === 'decline') {
      triggerHaptic('call-decline');
      dragXRef.current = -maxTravelRef.current;
      setDragX(-maxTravelRef.current);
      onDecline();
      return;
    }
    dragXRef.current = 0;
    setDragX(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'Enter') {
      e.preventDefault();
      triggerHaptic('call-answer');
      onAnswer();
    } else if (e.key === 'ArrowLeft' || e.key === 'Escape') {
      e.preventDefault();
      triggerHaptic('call-decline');
      onDecline();
    }
  };

  const dragProgress = maxTravelRef.current > 0 ? dragX / maxTravelRef.current : 0;
  const isPullingRight = dragX > 18;
  const isPullingLeft = dragX < -18;

  return (
    <main
      data-testid="incoming-call-screen"
      className="min-h-dvh w-full bg-gradient-to-b from-[#060b18] via-[#0b111d] to-[#000000] text-white flex flex-col items-center justify-between safe-area-screen select-none overflow-hidden"
    >
      {/* Top Caller Identity */}
      <div className="flex flex-col items-center pt-10 sm:pt-14">
        <div className="relative flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#a8b8ff]/20 animate-ring-ripple"
          />
          <div className="p-3.5 rounded-full bg-white/8">
            <div className="p-3 rounded-full bg-white/12">
              <PoliceAvatar
                variant="call"
                sizeClass="w-40 h-40 sm:w-44 sm:h-44"
                avatarUrl={character.avatarUrl}
                alt={character.name}
              />
            </div>
          </div>
        </div>

        <h1 className="font-display font-bold text-[38px] leading-tight text-white mt-6 tracking-wide">
          {character.name}
        </h1>
        <p className="font-body font-bold text-[18px] leading-snug text-[#a8b8ff] mt-1">
          Gələn zəng...
        </p>
      </div>

      {/* Bottom Horizontal Swipe Slider Bar — strictly NO text labels inside */}
      <div className="w-full flex flex-col items-center pb-6 sm:pb-10">
        <div
          ref={trackRef}
          data-testid="call-swipe-track"
          className="relative w-full max-w-[336px] h-[78px] rounded-full border border-white/15 bg-white/10 backdrop-blur-md flex items-center justify-between px-3 shadow-[0_12px_32px_rgba(0,0,0,0.45)] touch-none"
          style={{
            backgroundColor: isPullingRight
              ? `rgba(16, 185, 129, ${Math.min(0.28, 0.1 + Math.abs(dragProgress) * 0.18)})`
              : isPullingLeft
              ? `rgba(186, 26, 26, ${Math.min(0.28, 0.1 + Math.abs(dragProgress) * 0.18)})`
              : undefined,
          }}
        >
          {/* Left Decline Indicator (no text) */}
          <div className="flex items-center gap-2 pointer-events-none" aria-hidden="true">
            <div className="w-12 h-12 rounded-full bg-[#ba1a1a]/30 text-[#ff8585] flex items-center justify-center">
              <PhoneOff className="w-5 h-5" />
            </div>
            <ChevronsLeft className="w-5 h-5 text-[#ff8585] animate-chevron-left" />
          </div>

          {/* Right Answer Indicator (no text) */}
          <div className="flex items-center gap-2 pointer-events-none" aria-hidden="true">
            <ChevronsRight className="w-5 h-5 text-[#4edea3] animate-chevron-right" />
            <div className="w-12 h-12 rounded-full bg-[#10b981]/30 text-[#4edea3] flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
          </div>

          {/* Draggable Center White/Mint Handle */}
          <div
            role="slider"
            tabIndex={0}
            data-testid="call-swipe-handle"
            aria-label="Zəngi cavablandırmaq üçün sağa, rədd etmək üçün sola sürüşdürün"
            aria-valuemin={-100}
            aria-valuemax={100}
            aria-valuenow={Math.round(dragProgress * 100)}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onKeyDown={handleKeyDown}
            style={{
              transform: `translateX(${dragX}px)`,
            }}
            className={`absolute left-1/2 -ml-8 w-16 h-16 rounded-full border-2 shadow-[0_6px_22px_rgba(0,0,0,0.45)] flex items-center justify-center cursor-grab active:cursor-grabbing touch-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#4edea3] ${
              isDragging ? '' : 'transition-transform duration-200 ease-out'
            } ${
              isPullingLeft
                ? 'bg-[#ffe4e4] border-[#ff9b9b] text-[#ba1a1a]'
                : 'bg-[#dcfce7] border-white text-[#00875a]'
            }`}
          >
            {isPullingLeft ? (
              <PhoneOff className="w-7 h-7 stroke-[2.5]" aria-hidden="true" />
            ) : (
              <Phone className="w-7 h-7 stroke-[2.5]" aria-hidden="true" />
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
