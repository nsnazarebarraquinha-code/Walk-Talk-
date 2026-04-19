import { Mic, MicOff, Radio, Users, Activity } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { useWalkieTalkie } from './hooks/useWalkieTalkie';
import { cn } from './lib/utils';
import './index.css';

const FREQUENCIES = [
  { id: 'ch1', name: 'Canal 1 (144.000 MHz)' },
  { id: 'ch2', name: 'Canal 2 (144.025 MHz)' },
  { id: 'ch3', name: 'Canal 3 (144.050 MHz)' },
  { id: 'ch4', name: 'Canal 4 (144.075 MHz)' },
];

export default function App() {
  const [selectedChannel, setSelectedChannel] = useState(FREQUENCIES[0]);
  const { peers, activeTalkers, isTalking, startTalking, stopTalking, error } = useWalkieTalkie(selectedChannel.id);
  const [started, setStarted] = useState(false);

  if (!started) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-[#e5e5e5] flex items-center justify-center p-4 overflow-hidden relative font-sans">
        {/* Background text decoration for consistency */}
        <div className="absolute top-10 left-10 text-[120px] font-serif italic text-[#141414] select-none z-0 pointer-events-none hidden md:block">
          Relay
        </div>
        <div className="bg-[#121212] rounded-[60px] border-[8px] border-[#1f1f1f] shadow-2xl p-8 max-w-[380px] w-full flex flex-col items-center text-center relative z-10">
          <div className="w-20 h-20 rounded-full border border-[#c5a059]/40 flex items-center justify-center mb-6 bg-[#1a1a1a]">
            <Radio className="w-10 h-10 text-[#c5a059]" />
          </div>
          <h1 className="text-2xl font-light tracking-tighter text-[#e5e5e5] mb-2">Comms Link</h1>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#a1a1a1] mb-8">
            Secure Channel Initialization
          </p>
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-xl text-sm mb-6 w-full">
              {error}
            </div>
          )}
          <button 
            onClick={() => setStarted(true)}
            className="w-full bg-gradient-to-tr from-[#1a1a1a] to-[#262626] border border-[#c5a059]/60 shadow-[0_10px_20px_rgba(0,0,0,0.4)] text-[#c5a059] font-semibold py-4 rounded-full transition-all hover:scale-[1.02] active:scale-95 uppercase tracking-widest text-[11px]"
          >
            Connect Server
          </button>
        </div>
      </div>
    );
  }

  const someoneIsTalking = activeTalkers.size > 0 && !isTalking;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#e5e5e5] flex items-center justify-center p-4 font-sans select-none overflow-hidden relative">
      
      {/* Background Text Decoration */}
      <div className="absolute top-10 left-10 text-[120px] font-serif italic text-[#141414] select-none z-0 pointer-events-none hidden md:block">
        Relay
      </div>
      <div className="absolute bottom-10 right-10 text-[120px] font-mono text-[#141414] select-none z-0 pointer-events-none hidden md:block">
        446.0
      </div>

      {/* Mobile Handset Mockup Container */}
      <div className="relative w-full max-w-[380px] h-full min-h-[680px] max-h-[800px] bg-[#121212] rounded-[60px] border-[8px] border-[#1f1f1f] shadow-2xl flex flex-col p-6 z-10">
        
        {/* Status Bar */}
        <div className="flex justify-between items-center mb-8 px-2">
          <span className="text-[12px] font-medium tracking-widest text-[#a1a1a1]">
             {peers.length > 0 ? `${peers.length} PEERS` : 'SEARCHING'}
          </span>
          <div className="flex gap-2 items-center">
            <Activity className={cn("w-3 h-3", isTalking || someoneIsTalking ? "text-[#c5a059] animate-pulse" : "text-[#525252]")} />
            <span className="text-[10px] uppercase tracking-tighter text-[#c5a059]">SYNC</span>
          </div>
        </div>

        {/* Frequency Display Area */}
        <div className="flex flex-col items-center mb-8">
          <p className="text-[10px] uppercase tracking-[0.3em] text-[#525252] mb-2">Current Frequency</p>
          <h1 className={cn(
             "text-5xl font-light tracking-tighter font-mono transition-colors duration-300",
             isTalking ? "text-[#c5a059] drop-shadow-[0_0_15px_rgba(197,160,89,0.4)]" : "text-[#e5e5e5]"
          )}>
            {selectedChannel.name.match(/\d+\.\d+/)?.[0] || '---.---'}
            <span className="text-[#c5a059] ml-1 text-2xl">MHz</span>
          </h1>
          <div className="flex items-center gap-2 mt-4 px-3 py-1 bg-[#1a1a1a] rounded-full border border-[#1f1f1f]">
            <div className={cn(
                "w-2 h-2 rounded-full",
                peers.length > 0 ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-[#c5a059] animate-pulse shadow-[0_0_8px_rgba(197,160,89,0.5)]"
             )}></div>
            <span className="text-[10px] uppercase tracking-widest text-[#a1a1a1]">
                {peers.length > 0 ? `Secure Channel D-${selectedChannel.id.replace('ch','')}` : 'Waiting Signal'}
            </span>
          </div>
        </div>

        {/* Channel Selector */}
        <div className="flex flex-col items-center mb-8 w-full relative z-20">
          <div className="grid grid-cols-4 gap-2 w-full px-2">
            {FREQUENCIES.map((freq) => (
              <button
                key={freq.id}
                onClick={() => setSelectedChannel(freq)}
                className={cn(
                  "py-2 rounded-full text-[10px] font-mono tracking-wider transition-all border",
                  selectedChannel.id === freq.id 
                    ? "bg-[#1a1a1a] text-[#c5a059] border-[#c5a059]/40 shadow-inner" 
                    : "bg-transparent text-[#525252] border-[#1f1f1f] hover:border-[#c5a059]/20 hover:text-[#a1a1a1]"
                )}
              >
                CH-{freq.id.replace('ch', '')}
              </button>
            ))}
          </div>
        </div>

        {/* PTT Button Section */}
        <div className="flex-1 flex flex-col items-center justify-center relative my-4">
          <div className={cn(
            "w-56 h-56 rounded-full border flex items-center justify-center relative transition-all duration-300",
            isTalking ? "border-[#c5a059]/60 bg-[#c5a059]/5" : "border-[#c5a059]/20"
          )}>
            <div className={cn(
               "w-48 h-48 rounded-full border-[1px] flex items-center justify-center transition-all duration-300",
               isTalking ? "border-[#c5a059]/80 bg-[#c5a059]/10 scale-[1.02]" : "border-[#c5a059]/40"
            )}>
              <button
                onPointerDown={startTalking}
                onPointerUp={stopTalking}
                onPointerLeave={stopTalking}
                onContextMenu={(e) => e.preventDefault()}
                className={cn(
                  "w-40 h-40 rounded-full bg-gradient-to-tr from-[#1a1a1a] to-[#262626] border shadow-[0_20px_40px_rgba(0,0,0,0.4)] flex flex-col items-center justify-center transition-all duration-200 active:scale-95 touch-none select-none",
                  isTalking ? "border-[#c5a059] drop-shadow-[0_0_20px_rgba(197,160,89,0.3)] shadow-inner" : "border-[#c5a059]/60"
                )}
              >
                <span className={cn(
                  "text-[11px] uppercase tracking-[0.2em] mb-1 font-semibold transition-colors duration-200",
                  isTalking ? "text-[#e5e5e5]" : "text-[#c5a059]"
                )}>
                  {isTalking ? "Transmitting" : "Hold to"}
                </span>
                <span className={cn(
                  "text-2xl font-serif italic transition-colors duration-200",
                  isTalking ? "text-[#c5a059]" : "text-white"
                )}>
                  Talk
                </span>
              </button>
            </div>
          </div>
          <p className="absolute -bottom-4 text-[10px] uppercase tracking-widest text-[#525252]">
            {someoneIsTalking ? "Receiving Signal..." : "Intercom Ready"}
          </p>
        </div>

        {/* Contacts / Status Bar */}
        <div className="mt-auto flex justify-around items-center w-full pt-6 border-t border-[#1f1f1f]">
          {/* TX Status */}
          <div className="flex flex-col items-center w-16">
            <div className={cn(
                "w-10 h-10 rounded-full border flex items-center justify-center mb-1 bg-[#1a1a1a] transition-all duration-300",
                isTalking ? "border-[#c5a059]" : "border-[#525252]"
            )}>
               <span className={cn("text-[10px]", isTalking ? "text-[#c5a059]" : "text-[#525252]")}>TX</span>
            </div>
            <span className="text-[9px] uppercase tracking-tighter text-[#525252]">Transmit</span>
          </div>
          
          {/* Main Status */}
          <div className="flex flex-col items-center">
            <div className={cn(
              "w-12 h-12 rounded-full border-2 flex items-center justify-center mb-1 bg-[#1a1a1a] transition-colors duration-300",
              isTalking || someoneIsTalking || peers.length > 0 ? "border-[#c5a059]" : "border-[#1f1f1f]"
            )}>
              <span className={cn(
                "text-[10px]",
                isTalking || someoneIsTalking || peers.length > 0 ? "text-[#e5e5e5]" : "text-[#525252]"
              )}>
                NET
              </span>
            </div>
            <span className={cn(
              "text-[9px] uppercase tracking-tighter",
              isTalking || someoneIsTalking || peers.length > 0 ? "text-[#e5e5e5]" : "text-[#525252]"
            )}>
              {peers.length > 0 ? 'Active' : 'Offline'}
            </span>
          </div>

          {/* RX Status */}
          <div className="flex flex-col items-center w-16">
            <div className={cn(
                "w-10 h-10 rounded-full border flex items-center justify-center mb-1 bg-[#1a1a1a] transition-all duration-300",
                someoneIsTalking ? "border-[#c5a059]" : "border-[#525252]"
            )}>
               <span className={cn("text-[10px]", someoneIsTalking ? "text-[#c5a059]" : "text-[#525252]")}>RX</span>
            </div>
            <span className="text-[9px] uppercase tracking-tighter text-[#525252]">Receive</span>
          </div>
        </div>

        {/* Home Indicator */}
        <div className="w-32 h-1 bg-[#1f1f1f] rounded-full self-center mt-6 mb-1"></div>
      </div>
    </div>
  );
}

